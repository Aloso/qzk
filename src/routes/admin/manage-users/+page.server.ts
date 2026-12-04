import { canManageUsers, canSeeUser, unauthorized } from '#backend/permissions.js'
import { listUsers } from '#backend/user.ts'

export async function load({ parent }) {
	const { user } = await parent()
	if (!canManageUsers(user)) unauthorized()

	const users = await listUsers()
	const filtered = users.filter(u => canSeeUser(user, u))

	return { users: filtered }
}
