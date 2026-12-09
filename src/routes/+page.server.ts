import { listQuzEvents, type LimitedQuzEvent } from '#backend/event.js'
import { limitEventForUser } from '#backend/permissions.js'
import data from '#lib/contentful/data.js'
import { selectBlogPostPreview } from '#lib/contentful/selector/index.js'
import type { BlogPostPreviewTransformed, GeneralInfoTransformed } from '#lib/data/index.js'
import { getEndOfTime } from '#lib/events/intersections.js'

interface Feedback {
	id: string
	date: number
}

export interface Data {
	generalInfo: GeneralInfoTransformed
	posts: BlogPostPreviewTransformed[]
	events: LimitedQuzEvent[]
	feedback?: Feedback
}

export async function load({ cookies }): Promise<Data> {
	const eventsRaw = await listQuzEvents({}, 'public')
	const eventsParsed = eventsRaw.map(e => limitEventForUser(undefined, e))

	const now = Date.now()
	const inOneMonth = now + 30 * 24 * 60 * 60 * 1000
	// const events = eventsParsed.filter(e => {
	// 	const filteredTimes = (Array.isArray(e.time) ? e.time : [e.time]).filter(
	// 		time => +time.start < inOneMonth && getEndOfTime(time) > now,
	// 	)
	// 	e.time = filteredTimes
	// 	return e.time.length > 0
	// })
	const events = eventsParsed.map(e => {
		e.allTimes = e.times
		e.times = e.allTimes.filter(time => +time.start < inOneMonth && getEndOfTime(time) > now)
		if (e.times.length === 0) {
			e.descDe = ''
		}
		return e
	})
	events.sort((a, b) => {
		const aTime = a.times[0] ?? a.allTimes![0]
		const bTime = b.times[0] ?? b.allTimes![0]
		return +aTime.start - +bTime.start
	})

	const feedbackCookie = cookies.get('feedback_v1')
	const feedback = feedbackCookie ? (JSON.parse(feedbackCookie) as Feedback) : undefined

	return {
		generalInfo: data.generalInfo,
		posts: data.blogPost.slice(0, 2).map(blogPost => selectBlogPostPreview(blogPost.fields)),
		events,
		feedback,
	}
}
