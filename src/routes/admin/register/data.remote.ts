import { getUserWithPassword, updateUserPassword } from '#backend/user.ts'
import { form, getRequestEvent } from '$app/server'
import { error, redirect } from '@sveltejs/kit'
import * as z from 'zod'

export const setPassword = form(
	z
		.object({
			userName: z.string(),
			token: z.string(),
			newPassword: z.string().min(8, 'Passwort muss mindestens 8 Zeichen lang sein'),
			repeatPassword: z.string(),
		})
		.refine(data => data.newPassword === data.repeatPassword, {
			message: 'Passwörter stimmen nicht überein',
			path: ['repeatPassword'],
		}),
	async ({ userName, token, newPassword }) => {
		const user = await getUserWithPassword(userName, token)
		if (!user) error(401, 'Registrierungslink ungültig')

		await updateUserPassword(user.id, newPassword)

		const cookieString = btoa(`${userName}@${newPassword}`).replaceAll('=', '')
		getRequestEvent().cookies.set('_qzkCred', cookieString, {
			httpOnly: true,
			secure: true,
			sameSite: 'strict',
			path: '/',
		})
		redirect(303, '/admin/welcome')
	},
)
