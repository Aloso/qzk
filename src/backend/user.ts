import type { Cookies } from '@sveltejs/kit'
import { env } from 'cloudflare:workers'
import * as z from 'zod'
import { dbo } from './dbo'
import { getCredentials } from './events/http'
import { hashPassword, verifyPassword } from './passwords'

export const userSchema = z.object({
	id: z.uuid(),
	name: z.string(),
	email: z.email(),
	emailPendingVerification: z.email().nullable().optional(),
	created: z.int().pipe(z.coerce.date()),
	roles: z
		.string()
		.transform(s =>
			(s === '' ? [] : s.split(',')).map(dbRole => {
				if (dbRole === 'admin') return 'coordinator'
				else if (dbRole === 'organizer') return 'groupLead'
				else return dbRole
			}),
		)
		.pipe(z.enum(['coordinator', 'groupLead', 'userManager', 'webmaster']).array()),
	pwHash: z
		.string()
		.nullable()
		.transform((_): string | undefined => undefined) // never expose the password hash to the outside
		.optional(),
})

export type User = z.output<typeof userSchema>

const userDbo = dbo('user', ['id'], userSchema, user => ({
	...user,
	roles: user.roles?.join(','),
	created: user.created?.getTime(),
}))

export async function login(cookies: Cookies, password?: string): Promise<User | undefined> {
	const credentials = getCredentials(cookies)
	if (!credentials) return
	return getUserWithPassword(credentials.user, password ?? credentials.password)
}

export async function getUserWithPassword(
	name: string,
	password: string,
): Promise<User | undefined> {
	const query = userDbo.select().where('name', '=', name)
	const user = await query.firstRaw(env.DB)
	if (!user) return

	const isValid = await verifyPassword(user.pwHash!, password)
	return isValid ? query.parseRaw(user) : undefined
}

export async function getUser(id: string): Promise<User | null> {
	return userDbo.select().where('id', '=', id).first(env.DB)
}

export async function listUsers(): Promise<User[]> {
	const users = await userDbo.select().orderBy('name', 'ASC').all(env.DB)
	return users.results
}

export async function insertUser(user: User): Promise<boolean> {
	return await userDbo.insert(user).run(env.DB)
}

export async function updateUser(user: Partial<User> & Pick<User, 'id'>): Promise<boolean> {
	return await userDbo.update(user).run(env.DB)
}

export async function updateUserPassword(userId: string, password: string): Promise<boolean> {
	return await userDbo.update({ id: userId, pwHash: await hashPassword(password) }).run(env.DB)
}

export async function deleteUser(userId: string): Promise<boolean> {
	return await userDbo.delete({ id: userId }).run(env.DB)
}
