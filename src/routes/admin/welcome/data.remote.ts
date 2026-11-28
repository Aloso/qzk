import { login, updateUser, updateUserPassword } from '#backend/user.ts'
import { form, getRequestEvent } from '$app/server'
import { error } from '@sveltejs/kit'
import * as z from 'zod'

export const saveUser = form(
	z.object({
		name: z.string().trim().nonempty('Name darf nicht leer sein'),
		email: z.email('Keine gültige E-Mail-Adresse'),
	}),
	async ({ name, email }) => {
		const user = await login(getRequestEvent().request)
		if (!user) error(401, 'Authentifizierung notwendig')

		return updateUser({ ...user, name, email })
	},
)

export const updatePassword = form(
	z
		.object({
			oldPassword: z.string().nonempty('Bitte gib dein bisheriges Passwort ein'),
			newPassword: z.string().min(8, 'Passwort muss mindestens 8 Zeichen lang sein'),
			repeatPassword: z.string(),
		})
		.refine(data => data.newPassword === data.repeatPassword, {
			message: 'Passwörter stimmen nicht überein',
			path: ['repeatPassword'],
		}),
	async ({ oldPassword, newPassword }) => {
		const user = await login(getRequestEvent().request, oldPassword)
		if (!user) error(401, 'Authentifizierung notwendig')

		return updateUserPassword(user.id, newPassword)
	},
)
