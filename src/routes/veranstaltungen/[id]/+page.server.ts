import { selectQuzEvent } from '#backend/event.js'
import { limitEventForUser } from '#backend/permissions.js'
import { login } from '#backend/user.js'
import { error } from '@sveltejs/kit'

export async function load({ params }) {
	const user = await login()
	const event = await selectQuzEvent(params.id)
	if (!event) error(404, 'Veranstaltung nicht gefunden')

	return {
		event: limitEventForUser(user, event),
		user,
	}
}
