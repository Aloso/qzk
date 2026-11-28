import { getUserWithPassword } from '#backend/user.ts'
import { error } from '@sveltejs/kit'

export async function load({ url }) {
	const name = url.searchParams.get('user')
	const token = url.searchParams.get('token')
	if (!name || !token) error(400, 'Fehlende URL-Parameter')

	const user = await getUserWithPassword(name, token)
	if (!user) error(401, 'Der Link ist ungültig')

	return {
		userName: user.name,
		userRoles: user.roles,
		token,
	}
}
