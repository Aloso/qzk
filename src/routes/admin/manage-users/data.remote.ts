import { deleteUser, insertUser, login, updateUser } from '#backend/user.ts'
import { command, form, getRequestEvent } from '$app/server'
import { error, invalid } from '@sveltejs/kit'
import { v4 } from 'uuid'
import * as z from 'zod'

export const changeUser = form(
	z.object({
		id: z.uuid(),
		name: z.string().trim().nonempty('Name darf nicht leer sein'),
		email: z.email('Keine gültige E-Mail-Adresse'),
		isAdmin: z.boolean().optional(),
		isOrganizer: z.boolean().optional(),
		isUserManager: z.boolean().optional(),
	}),
	async ({ id, name, email, isAdmin, isOrganizer, isUserManager }) => {
		const user = await login(getRequestEvent().request)
		if (!user) error(401, 'Authentifizierung notwendig')
		if (!user.roles.includes('userManager')) error(401, 'Keine ausreichende Berechtigung')

		const roles: ('admin' | 'organizer' | 'userManager')[] = [
			isAdmin ? ('admin' as const) : undefined,
			isOrganizer ? ('organizer' as const) : undefined,
			isUserManager ? ('userManager' as const) : undefined,
		].filter(r => r !== undefined)

		try {
			return await updateUser({ id, name, email, roles })
		} catch {
			invalid(
				'Der User konnte nicht bearbeitet werden, womöglich ist der Name oder die E-Mail-Adresse bereits vergeben!',
			)
		}
	},
)

export const createUser = form(
	z.object({
		name: z.string().trim().nonempty('Name darf nicht leer sein'),
		email: z.email('Keine gültige E-Mail-Adresse'),
		isAdmin: z.boolean().optional(),
		isOrganizer: z.boolean().optional(),
		isUserManager: z.boolean().optional(),
	}),
	async ({ name, email, isAdmin, isOrganizer, isUserManager }) => {
		const user = await login(getRequestEvent().request)
		if (!user) error(401, 'Authentifizierung notwendig')
		if (!user.roles.includes('userManager')) error(401, 'Keine ausreichende Berechtigung')

		const roles: ('admin' | 'organizer' | 'userManager')[] = [
			isAdmin ? ('admin' as const) : undefined,
			isOrganizer ? ('organizer' as const) : undefined,
			isUserManager ? ('userManager' as const) : undefined,
		].filter(r => r !== undefined)

		try {
			return await insertUser({
				id: v4(),
				name,
				email,
				emailPendingVerification: email,
				created: new Date(),
				roles,
			})
		} catch {
			invalid(
				'Der User konnte nicht erstellt werden, womöglich ist der Name oder die E-Mail-Adresse bereits vergeben!',
			)
		}
	},
)

export const removeUser = command(z.object({ userId: z.uuid() }), async ({ userId }) => {
	const user = await login(getRequestEvent().request)
	if (!user) error(401, 'Authentifizierung notwendig')
	if (!user.roles.includes('userManager')) error(401, 'Keine ausreichende Berechtigung')

	return deleteUser(userId)
})
