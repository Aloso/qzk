import { createMailer } from '#backend/email.ts'
import { getSecureRandomToken, hashPassword } from '#backend/passwords.ts'
import { deleteUser, insertUser, login, updateUser } from '#backend/user.ts'
import { escapeHtml } from '#lib/utils/sanitize.ts'
import { CONTACT_FORM_RECIPIENT } from '$app/env/private'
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

		const token = getSecureRandomToken()
		const pwHash = await hashPassword(token)

		try {
			await insertUser({
				id: v4(),
				name,
				email,
				emailPendingVerification: email,
				created: new Date(),
				roles,
				pwHash,
			})
		} catch {
			invalid(
				'Der User konnte nicht erstellt werden, womöglich ist der Name oder die E-Mail-Adresse bereits vergeben!',
			)
		}

		const htmlBody = `Hallo ${user.name},

für Dich wurde ein Account auf <a href="https://queereszentrumkassel.de">queereszentrumkassel.de</a> erstellt. Mit diesem Accounts kannst du Veranstaltungen veröffentlichen, bearbeiten und löschen.

Um den Account freizuschalten, öffne bitte folgenden Link: <b><a href="https://queereszentrumkassel.de/admin/register?user=${escapeHtml(user.name)}&token=${escapeHtml(token)}">Account freischalten</a></b>`
			.split('\n\n')
			.map(
				p =>
					`<p style="font-size:16px;margin:0 0 14px 0;white-space:pre-wrap">${escapeHtml(p)}</p>`,
			)
			.join('\n')

		const mailer = await createMailer()
		await mailer.send({
			from: { name: 'Queeres Zentrum Kassel', email: 'website@queereszentrumkassel.de' },
			reply: { name: 'Queeres Zentrum Kassel', email: CONTACT_FORM_RECIPIENT },
			to: user.email,
			subject: 'Dein Account beim Queeren Zentrum',
			html: `<!DOCTYPE html>
<html>
<body style="font-family: Segoe UI, Roboto, sans-serif; font-size: 14px;">
  ${htmlBody}
  <div style="opacity: 0.7; margin: 28px 0 0 0">Queeres Zentrum Kassel</div>
  <div style="opacity: 0.7; margin: 14px 0 0 0">Falls du diese E-Mail irrtümlich erhalten hast, informiere uns bitte darüber, indem du auf die E-Mail antwortest. Vielen Dank!</div>
</body>
</html>`,
		})
	},
)

export const removeUser = command(z.object({ userId: z.uuid() }), async ({ userId }) => {
	const user = await login(getRequestEvent().request)
	if (!user) error(401, 'Authentifizierung notwendig')
	if (!user.roles.includes('userManager')) error(401, 'Keine ausreichende Berechtigung')

	return deleteUser(userId)
})
