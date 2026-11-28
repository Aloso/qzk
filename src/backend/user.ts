import { env } from 'cloudflare:workers'
import { v4 } from 'uuid'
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
		.transform(s => (s === '' ? [] : s.split(',')))
		.pipe(z.enum(['admin', 'organizer', 'userManager', 'webmaster']).array()),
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

export async function login(request: Request, password?: string) {
	const credentials = getCredentials(request)
	if (!credentials) return
	return getUserWithPassword(credentials.user, password ?? credentials.password)
}

export async function initAdminUsers() {
	const admins = await userDbo
		.select(['count(*)', 'count'])
		.where('roles', 'LIKE', '%admin%')
		.first(env.DB)

	if (admins?.count === 0) {
		const envAdmins = (
			await Promise.all(
				Object.entries(env).map(async ([variable, value]) => {
					if (variable.startsWith('USER__')) {
						const name = variable.replace('USER__', '')
						return [{ name, pwHash: await hashPassword(value as string) }]
					}
					return []
				}),
			)
		).flat()

		env.DB.batch(
			envAdmins.map(admin =>
				userDbo
					.insert({
						id: v4(),
						name: admin.name,
						email: `${v4()}@dummy.qzk.pages.dev`,
						created: new Date(),
						roles:
							admin.name === 'Lu'
								? ['webmaster', 'admin', 'userManager', 'organizer']
								: admin.name === 'Fred'
									? ['admin', 'userManager']
									: ['admin'],
						pwHash: admin.pwHash,
					})
					.build(env.DB, false),
			),
		)
	}
}

export async function getUserWithPassword(name: string, password: string): Promise<User | null> {
	const query = userDbo.select().where('name', '=', name)
	const user = await query.firstRaw(env.DB)
	if (!user) return null

	const isValid = await verifyPassword(user.pwHash!, password)
	return isValid ? query.parseRaw(user) : null
}

export async function listUsers(): Promise<User[]> {
	const users = await userDbo
		.select()
		.where('roles', 'NOT LIKE', '%webmaster%') // make it impossible to modify/delete webmasters
		.orderBy('name', 'ASC')
		.all(env.DB)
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
