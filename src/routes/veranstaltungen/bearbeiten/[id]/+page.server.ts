import { selectQuzEvent } from '#backend/event.js'
import { canEditEvent, unauthorized } from '#backend/permissions.js'
import { login, type User } from '#backend/user.js'
import { error } from '@sveltejs/kit'

export async function load({ params }) {
	const user = await login()
	const event = await getEventForEditing(user, params.id)
	if (!event) error(404, 'Veranstaltung nicht gefunden')

	return { event, user }
}

async function getEventForEditing(user: User | undefined, id: string) {
	const event = await selectQuzEvent(id)
	if (!event) error(404, 'Veranstaltung nicht gefunden')
	if (!canEditEvent(user, event)) unauthorized()

	return event
}
