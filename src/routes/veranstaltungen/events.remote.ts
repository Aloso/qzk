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
import { translateParts } from '#backend/translation.ts'
import { login } from '#backend/user.ts'
import { sanitizeHtml, sanitizeHtmlPlain } from '#lib/utils/sanitize.ts'
import { command, query } from '$app/server'
import { error } from '@sveltejs/kit'
import { v4 as uuidV4 } from 'uuid'
import * as z from 'zod'

const eventFieldsSchema = z.object({
	id: z.uuid(),
	state: z.enum(['draft', 'public', 'archived']),

	titleDe: z.string().trim().nullish(),
	titleEn: z.string().trim().nullish(),
	summaryDe: z.string().trim().nullish(),
	summaryEn: z.string().trim().nullish(),
	descDe: z.string().trim().nullish(),
	descEn: z.string().trim().nullish(),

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

const hasRequiredEventText = (event: EventTextFields) =>
	(!!event.titleDe?.trim() || !!event.titleEn?.trim()) &&
	(!!event.descDe?.trim() || !!event.descEn?.trim())

const requiredEventTextMessage =
	'Name und Beschreibung müssen mindestens in einer Sprache ausgefüllt sein'

const eventSchema = eventFieldsSchema.refine(hasRequiredEventText, {
	message: requiredEventTextMessage,
})

const draftEventSchema = eventFieldsSchema
	.omit({ id: true, orgaNotes: true })
	.safeExtend({ state: z.literal('draft') })
	.refine(hasRequiredEventText, { message: requiredEventTextMessage })

export type QuzEventDraft = z.input<typeof draftEventSchema>

type EventTextFields = {
	titleDe?: string | null
	titleEn?: string | null
	summaryDe?: string | null
	summaryEn?: string | null
	descDe?: string | null
	descEn?: string | null
}

type TranslatedEvent<T> = Omit<T, keyof EventTextFields> & {
	titleDe: string
	titleEn?: string
	summaryDe?: string
	summaryEn?: string
	descDe: string
	descEn?: string
}

const eventTextPairs = [
	{ de: 'titleDe', en: 'titleEn', html: false },
	{ de: 'summaryDe', en: 'summaryEn', html: false },
	{ de: 'descDe', en: 'descEn', html: true },
] as const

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
	const translatedData = await translateMissingEventText(draftData)
	translatedData.descDe = sanitizeHtml(translatedData.descDe)
	if (translatedData.descEn) {
		translatedData.descEn = sanitizeHtml(translatedData.descEn)
	}
	sortEventTimes(translatedData.times)

	return insertQuzEvent({ id: uuidV4(), ...translatedData })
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

	const translatedData = await translateMissingEventText(eventData)
	translatedData.descDe = sanitizeHtml(translatedData.descDe)
	if (translatedData.descEn) {
		translatedData.descEn = sanitizeHtml(translatedData.descEn)
	}
	sortEventTimes(translatedData.times)

	return updateQuzEvent(translatedData)
})

async function translateMissingEventText<T extends EventTextFields>(
	event: T,
): Promise<TranslatedEvent<T>> {
	const translated = { ...event } as EventTextFields
	for (const targetLang of ['de', 'en'] as const) {
		const sourceLang = targetLang === 'de' ? 'en' : 'de'
		const missing = eventTextPairs.filter(pair => {
			const source = translated[pair[sourceLang]]
			const target = translated[pair[targetLang]]
			return hasText(source) && !hasText(target)
		})
		if (!missing.length) continue

		const results = await translateParts(
			missing.map(pair => ({ text: translated[pair[sourceLang]]!.trim(), html: pair.html })),
			sourceLang,
			targetLang,
		)
		missing.forEach((pair, index) => {
			translated[pair[targetLang]] = results[index].text
		})
	}

	if (!hasText(translated.titleDe) || !hasText(translated.descDe)) {
		error(400, 'Name und Beschreibung müssen mindestens in einer Sprache ausgefüllt sein')
	}
	const summaryDe = getSummary(translated.summaryDe, translated.descDe)
	const summaryEn = getSummary(translated.summaryEn, translated.descEn ?? translated.descDe)

	return {
		...event,
		titleDe: translated.titleDe,
		titleEn: hasText(translated.titleEn) ? translated.titleEn : undefined,
		summaryDe,
		summaryEn,
		descDe: translated.descDe,
		descEn: hasText(translated.descEn) ? translated.descEn : undefined,
	} as TranslatedEvent<T>
}

function getSummary(summary: string | null | undefined, description: string) {
	if (hasText(summary)) return summary
	const plainText = sanitizeHtmlPlain(description).trim()
	return plainText.length > 300 ? `${plainText.slice(0, 300)}...` : plainText
}

function hasText(value: string | null | undefined): value is string {
	return typeof value === 'string' && value.trim() !== ''
}

function sortEventTimes(times: QuzEvent['times']) {
	times.sort((t1, t2) => {
		return +new Date(t1.start) - +new Date(t2.start)
	})
}
