import { addDraft, deleteEvent, getEvent, putEvent } from '#backend/events/db.js'
import { parseEvent, type EventDto } from '#backend/events/event.js'
import { queryKey, queryState } from '#backend/events/http.js'
import {
	canDeleteEvent,
	canEditEventState,
	canSeeEvent,
	limitEventForUser,
	unauthorized,
} from '#backend/permissions.js'
import { login } from '#backend/user.js'
import type { WithSubmitter } from '#lib/events/types.js'
import { sanitizeHtml } from '#lib/utils/sanitize.js'
import { error } from '@sveltejs/kit'

// fetch
export async function GET({ cookies, url }): Promise<Response> {
	const user = await login(cookies)

	const key = queryKey(url.searchParams)
	if (!key) error(400, 'Missing key')

	const event = await getEvent(key)
	if (!canSeeEvent(user, event)) unauthorized()

	return Response.json(limitEventForUser(user, event))
}

// create draft
export async function POST({ request }): Promise<Response> {
	const event = parseEvent(await request.json())
	event.descDe = sanitizeHtml(event.descDe)
	if (event.descEn) {
		event.descEn = sanitizeHtml(event.descEn)
	}
	if (!event.submitter) error(400, 'Missing submitter data')

	await addDraft(event)
	return Response.json(event)
}

// edit
export async function PUT({ request, cookies, url }): Promise<Response> {
	const user = await login(cookies)

	const event = parseEvent(await request.json())
	if (!event.submitter) error(400, 'Missing submitter data')
	if (event.state !== 'draft' && !canEditEventState(user, event as EventDto & WithSubmitter))
		unauthorized()

	event.key = queryKey(url.searchParams) ?? event.key ?? error(400, 'Missing key')
	event.descDe = sanitizeHtml(event.descDe)
	if (event.descEn) {
		event.descEn = sanitizeHtml(event.descEn)
	}

	await putEvent(event, event.key)
	return Response.json(event)
}

// delete
export async function DELETE({ cookies, url }): Promise<Response> {
	const user = await login(cookies)

	const key = queryKey(url.searchParams) ?? error(400, 'Missing key')
	const state = queryState(url.searchParams) ?? error(400, 'Missing state')
	const event = await getEvent(key)

	if (!canDeleteEvent(user, event)) unauthorized()

	await deleteEvent(key, state)
	return new Response('OK')
}
