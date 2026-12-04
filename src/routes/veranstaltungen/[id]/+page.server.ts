import { getEvent } from '#backend/events/db.js'
import { limitEventForUser } from '#backend/permissions.js'
import { login } from '#backend/user.js'
import { wire2event } from '#lib/events/convert.js'

export async function load({ params, cookies }) {
	const user = await login(cookies)
	const event = await getEvent(params.id)

	return {
		event: wire2event<object>(limitEventForUser(user, event)),
		user,
	}
}
