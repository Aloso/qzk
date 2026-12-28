import {
	listQuzEvents,
	selectQuzEventNumber,
	type EventState,
	type QuzEvent,
} from '#backend/event.ts'
import { canSeeAllEvents, unauthorized } from '#backend/permissions.js'
import { getEndOfTime, isSingleTimeBetween } from '#lib/events/intersections.js'
import type { Time } from '#lib/events/types.js'
import * as z from 'zod'

interface Data {
	type: 'draft' | 'archived' | 'published' | 'past' | 'months'
	page: number
	maxPage: number
	count: number
	monthStart?: string
	events: QuzEvent[]
}

const limit = 24

const paramsSchema = z.union([
	z.object({
		type: z.enum(['draft', 'archived', 'published', 'past']),
		page: z.coerce.number().int().min(1),
	}),
	z.object({
		type: z.literal('months'),
		page: z.iso.date(),
	}),
])

export async function load({ params, parent }): Promise<Data> {
	const { user } = await parent()
	if (!canSeeAllEvents(user)) unauthorized()

	const { type, page } = paramsSchema.parse(params)

	if (type === 'months') {
		const date = new Date(page)
		const monthStart = +date
		date.setMonth(date.getMonth() + 1)
		const monthEnd = +date - 1

		const { length, events } = await filterAndTransformEvents(
			'public',
			time => isSingleTimeBetween(time, monthStart, monthEnd),
			(a, b) => getSortTimeEnd(b) - getSortTimeEnd(a),
		)
		return { type, page: 1, maxPage: 1, count: length, events, monthStart: page }
	}

	const { length, events } = await getEvents(type, (page - 1) * limit)
	return { type, page, maxPage: Math.ceil(length / limit), count: length, events }
}

async function getEvents(
	type: 'draft' | 'archived' | 'published' | 'past',
	start: number,
): Promise<{ length: number; events: (QuzEvent & { allTimes?: QuzEvent['times'] })[] }> {
	if (type === 'draft' || type === 'archived') {
		const length = await selectQuzEventNumber(type)
		const events = await listQuzEvents({ start, limit }, type)
		return { length, events }
	} else if (type === 'published') {
		const now = Date.now()
		return filterAndTransformEvents(
			'public',
			time => getEndOfTime(time) > now,
			(a, b) => getSortTime(a) - getSortTime(b),
			start,
		)
	} else {
		// past
		const now = Date.now()
		return filterAndTransformEvents(
			'public',
			time => getEndOfTime(time) <= now,
			(a, b) => getSortTimeEnd(b) - getSortTimeEnd(a),
			start,
		)
	}
}

async function filterAndTransformEvents(
	state: EventState,
	filterTimes: (time: Time) => boolean,
	sortTimes: (a: QuzEvent, b: QuzEvent) => number,
	start?: number,
): Promise<{ length: number; events: (QuzEvent & { allTimes: QuzEvent['times'] })[] }> {
	const events = await listQuzEvents({ start: 0 }, state)
	const filteredEvents = events
		.map((event): QuzEvent & { allTimes: QuzEvent['times'] } => {
			const allTimes = event.times
			return { ...event, allTimes, times: allTimes.filter(filterTimes) }
		})
		.filter(event => event.times.length > 0)
		.sort(sortTimes)

	if (start !== undefined) {
		return {
			length: filteredEvents.length,
			events: filteredEvents.slice(start, start + limit),
		}
	}

	return { length: filteredEvents.length, events: filteredEvents }
}

function getSortTime(event: QuzEvent): number {
	return event.times[0]?.start.getTime() ?? 0
}

function getSortTimeEnd(event: QuzEvent): number {
	const t: Time | undefined = event.times[event.times.length - 1]
	return t?.end?.getTime() ?? t?.start.getTime() ?? 0
}
