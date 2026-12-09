import {
	deleteQuzEvent,
	insertQuzEvent,
	listQuzEvents,
	selectQuzEvent,
	updateQuzEvent,
	type LimitedQuzEvent,
	type QuzEvent,
} from '#backend/event.ts'
import {
	canDeleteEvent,
	canEditEvent,
	canEditEventState,
	limitEventForUser,
	unauthorized,
} from '#backend/permissions.ts'
import { login } from '#backend/user.ts'
import { sanitizeHtml } from '#lib/utils/sanitize.ts'
import { command, query } from '$app/server'
import { error } from '@sveltejs/kit'
import { v4 as uuidV4 } from 'uuid'
import * as z from 'zod'

const eventSchema = z.object({
	id: z.uuid(),
	state: z.enum(['draft', 'public', 'archived']),

	titleDe: z.string().trim().nonempty(),
	titleEn: z.string().trim().optional(),
	descDe: z.string().trim().nonempty(),
	descEn: z.string().trim().optional(),

	website: z.string().trim().pipe(z.httpUrl()).optional(),
	pictureUrl: z.string().trim().pipe(z.httpUrl()).optional(),

	organizer: z.object({
		name: z.string().trim().optional(),
		phone: z.string().trim().optional(),
		email: z.string().trim().pipe(z.email()).optional(),
		website: z.string().trim().pipe(z.httpUrl()).optional(),
	}),
	submitter: z.object({
		name: z.string().trim().nonempty(),
		email: z.string().trim().pipe(z.email()),
	}),
	orgaNotes: z.string().optional(),

	rngStart: z.number(),
	rngEnd: z.number(),

	times: z
		.union([
			z.object({
				variant: z.enum(['time-range', 'day-range']),
				start: z.date(),
				end: z.date(),
			}),
			z.object({
				variant: z.enum(['time', 'day']),
				start: z.date(),
				end: z.undefined().optional(),
			}),
		])
		.array(),
	place: z.object({
		name: z.string(),
		room: z.string().optional(),
		address: z.string().optional(),
		url: z.httpUrl('Die Teilnahme-URL ist ungültig').optional(),
		type: z.enum(['PHYSICAL', 'ONLINE'], { error: 'Ungültiger Typ des Orts' }),
	}),
	tags: z.string().array(),
	decoration: z.object({
		colors: z.number().array(),
		blendImage: z.string(),
	}),
})

const draftEventSchema = eventSchema
	.extend({ state: z.literal('draft') })
	.omit({ id: true, orgaNotes: true })

export type QuzEventDraft = z.input<typeof draftEventSchema>

export const listPublicEvents = query(async (): Promise<LimitedQuzEvent[]> => {
	const events = await listQuzEvents({}, 'public')
	return events.map(event => limitEventForUser(undefined, event))
})

export const getEventForEditing = query(z.uuid(), async (id: string) => {
	const user = await login()
	const event = await selectQuzEvent(id)
	if (!event) error(404, 'Veranstaltung nicht gefunden')
	if (!canEditEvent(user, event)) unauthorized()

	return event
})

export const createDraftEvent = command(draftEventSchema, async draftData => {
	draftData.descDe = sanitizeHtml(draftData.descDe)
	if (draftData.descEn) {
		draftData.descEn = sanitizeHtml(draftData.descEn)
	}
	sortEventTimes(draftData.times)

	return insertQuzEvent({ id: uuidV4(), ...draftData })
})

export const removeEvent = command(z.uuid(), async (id: string) => {
	const user = await login()
	const event = await selectQuzEvent(id)
	if (!event) error(404, 'Veranstaltung nicht gefunden')
	if (!canDeleteEvent(user, event)) unauthorized()

	return deleteQuzEvent(id)
})

export const setEventState = command(
	z.object({
		id: z.uuid(),
		state: z.enum(['draft', 'public', 'archived']),
	}),
	async ({ id, state }) => {
		const user = await login()
		const event = await selectQuzEvent(id)
		if (!event) error(404, 'Veranstaltung nicht gefunden')
		if (!canEditEventState(user, event)) unauthorized()

		return updateQuzEvent({ id, state })
	},
)

export const updateEvent = command(eventSchema, async eventData => {
	const user = await login()
	const event = await selectQuzEvent(eventData.id)
	if (!event) error(404, 'Veranstaltung nicht gefunden')
	if (event.state !== eventData.state) error(400)
	if (!canEditEvent(user, event)) unauthorized()

	eventData.descDe = sanitizeHtml(eventData.descDe)
	if (eventData.descEn) {
		eventData.descEn = sanitizeHtml(eventData.descEn)
	}
	sortEventTimes(eventData.times)

	return updateQuzEvent(eventData)
})

function sortEventTimes(times: QuzEvent['times']) {
	times.sort((t1, t2) => {
		return +new Date(t1.start) - +new Date(t2.start)
	})
}
