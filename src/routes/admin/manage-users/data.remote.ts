import { createMailer } from '#backend/email.ts'
import { getSecureRandomToken, hashPassword } from '#backend/passwords.ts'
import {
	canDeleteUser,
	canEditProfile,
	canEditRole,
	canManageUsers,
	unauthorized,
	type Role,
} from '#backend/permissions.ts'
import { deleteUser, getUser, insertUser, login, updateUser, type User } from '#backend/user.ts'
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
		isCoordinator: z.boolean().optional(),
		isGroupLead: z.boolean().optional(),
		isUserManager: z.boolean().optional(),
		isWebmaster: z.boolean().optional(),
	}),
	async ({ id, name, email, ...roleSetters }) => {
		const actor = await login(getRequestEvent().cookies)
		const user = await getUser(id)
		if (!user) error(400, 'User nicht gefunden')
		if (!canEditProfile(actor, user)) unauthorized()

		const roles = filterRoles(actor, roleSetters)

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
		isCoordinator: z.boolean().optional(),
		isGroupLead: z.boolean().optional(),
		isUserManager: z.boolean().optional(),
		isWebmaster: z.boolean().optional(),
	}),
	async ({ name, email, ...roleSetters }) => {
		const actor = await login(getRequestEvent().cookies)
		if (!canManageUsers(actor)) unauthorized()

		const roles = filterRoles(actor, roleSetters)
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

		const htmlBody = `Hallo ${name},

für Dich wurde ein Account auf <a href="https://queereszentrumkassel.de">queereszentrumkassel.de</a> erstellt. Mit diesem Account kannst Du Veranstaltungen veröffentlichen, bearbeiten und löschen.

Um den Account freizuschalten, öffne bitte folgenden Link:

<b><a href="https://queereszentrumkassel.de/admin/register?user=${escapeHtml(name)}&token=${escapeHtml(token)}" style="font-size:20px">Account freischalten</a></b>`
			.split('\n\n')
			.map(p => `<p style="font-size:16px;margin:0 0 14px 0;white-space:pre-wrap">${p}</p>`)
			.join('\n')

		const mailer = await createMailer()
		await mailer.send({
			from: { name: 'Queeres Zentrum Kassel', email: 'website@queereszentrumkassel.de' },
			reply: { name: 'Queeres Zentrum Kassel', email: CONTACT_FORM_RECIPIENT },
			to: email,
			subject: 'Dein Account beim Queeren Zentrum',
			html: `<!DOCTYPE html>
<html>
<body style="font-family: Segoe UI, Roboto, sans-serif; font-size: 14px;">
  ${htmlBody}
  <div style="opacity: 0.7; margin: 28px 0 0 0">Queeres Zentrum Kassel</div>
  <div style="opacity: 0.7; margin: 14px 0 0 0">Falls Du diese E-Mail irrtümlich erhalten hast, informiere uns bitte darüber, indem Du auf die E-Mail antwortest. Vielen Dank!</div>
</body>
</html>`,
		})
	},
)

export const removeUser = command(z.object({ userId: z.uuid() }), async ({ userId }) => {
	const actor = await login(getRequestEvent().cookies)
	if (!canManageUsers(actor)) unauthorized()
	const user = await getUser(userId)
	if (!user) error(400, 'User nicht gefunden')
	if (!canDeleteUser(actor, user)) unauthorized()

	return deleteUser(userId)
})

interface RoleSetters {
	isWebmaster?: boolean
	isUserManager?: boolean
	isCoordinator?: boolean
	isGroupLead?: boolean
}

function filterRoles(
	actor: User,
	{ isWebmaster, isUserManager, isCoordinator, isGroupLead }: RoleSetters,
): Role[] {
	const roleRecord: Record<Role, boolean | undefined> = {
		webmaster: isWebmaster,
		userManager: isUserManager,
		coordinator: isCoordinator,
		groupLead: isGroupLead,
	}
	return Object.entries(roleRecord).flatMap(([role, enabled]) =>
		enabled && canEditRole(actor, role as Role) ? (role as Role) : [],
	)
}
