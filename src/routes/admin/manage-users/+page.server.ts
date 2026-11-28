import { listUsers } from '#backend/user.ts'
import { error } from '@sveltejs/kit'

export async function load({ parent }) {
	const { userRoles } = await parent()
	if (!userRoles?.includes('userManager')) error(401, 'Keine ausreichende Berechtigung')

	return {
		users: await listUsers(),
	}
}
