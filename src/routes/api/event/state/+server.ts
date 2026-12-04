import { getEvent, setEventState } from '#backend/events/db.js'
import { queryKey, queryState } from '#backend/events/http.js'
import { canEditEventState, unauthorized } from '#backend/permissions.js'
import { login } from '#backend/user.js'
import { error } from '@sveltejs/kit'

// publish/unpublish/archive/unarchive
export async function PUT({ cookies, url }): Promise<Response> {
	const user = await login(cookies)

	const key = queryKey(url.searchParams)
	const state = queryState(url.searchParams)
	if (!key) error(401, 'Missing key')
	if (!state) error(401, 'Missing state')

	const event = await getEvent(key)
	if (!canEditEventState(user, event)) unauthorized()

	await setEventState(key, state)
	return new Response('OK')
}
