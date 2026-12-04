import { getAllEvents } from '#backend/events/db.js'
import { queryState } from '#backend/events/http.js'
import { canSeeAllEvents, limitEventForUser } from '#backend/permissions.js'
import { login } from '#backend/user.js'

// fetch all events
export async function GET({ request, cookies }): Promise<Response> {
	const user = await login(cookies)
	const state = canSeeAllEvents(user) ? (queryState(request) ?? 'public') : 'public'

	const events = await getAllEvents({}, state)
	const limitedEvents = events.map(event => limitEventForUser(user, event))

	return Response.json(limitedEvents)
}
