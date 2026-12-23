import { listQuzEvents } from '#backend/event.js'
import { limitEventForUser } from '#backend/permissions.js'
import { getEndOfTime } from '#lib/events/intersections.js'

export async function load() {
	const now = Date.now()
	const events = (await listQuzEvents({}, 'public'))
		.map(event => limitEventForUser(undefined, event))
		.map(event => ({
			...event,
			times: event.times
				.filter(time => getEndOfTime(time) > now)
				.sort((a, b) => +a.start - +b.start),
		}))
		.filter(event => event.times.length > 0)
		.sort((a, b) => +a.times[0].start - +b.times[0].start)

	return { events: events.slice(0, 30) }
}
