import { getAllEvents, getEventNumber } from '#backend/events/db.js'
import type { EventDto, EventState, FullEventDto } from '#backend/events/event.js'
import { wire2event, wire2time } from '#lib/events/convert.js'
import { getEndOfTime, isSingleTimeBetween } from '#lib/events/intersections.js'
import type { Event, Time, WithSubmitter } from '#lib/events/types.js'
import { error } from '@sveltejs/kit'
import * as z from 'zod'

interface Data {
	type: 'draft' | 'archived' | 'published' | 'past' | 'months'
	page: number
	maxPage: number
	count: number
	monthStart?: string
	events: (Event & WithSubmitter)[]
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
	const { userRoles } = await parent()
	if (!userRoles?.includes('admin')) error(401, 'Keine ausreichende Berechtigung')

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
): Promise<{ length: number; events: (Event & WithSubmitter)[] }> {
	if (type === 'draft' || type === 'archived') {
		const length = await getEventNumber(type)
		const events = (await getAllEvents({ start, limit }, type)) as FullEventDto[]
		return { length, events: events.map(wire2event) }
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
	sortTimes: (a: Event, b: Event) => number,
	start?: number,
): Promise<{ length: number; events: (Event & WithSubmitter)[] }> {
	const events = (await getAllEvents({ start: 0 }, state)) as (EventDto & WithSubmitter)[]
	const filteredEvents = events
		.map((event): Event & WithSubmitter => {
			const allTimes = event.times.map(wire2time)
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

function getSortTime(event: Event): number {
	return event.times[0]?.start.getTime() ?? 0
}

function getSortTimeEnd(event: Event): number {
	const t: Time | undefined = event.times[event.times.length - 1]
	return t?.end?.getTime() ?? t?.start.getTime() ?? 0
}
