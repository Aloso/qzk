import { getAllFeedback, type DbFeedback } from '#backend/feedback.js'
import { canSeeFeedback, unauthorized } from '#backend/permissions.js'

export interface Data {
	feedback: DbFeedback[]
}

export async function load({ parent }): Promise<Data> {
	const { user } = await parent()
	if (!canSeeFeedback(user)) unauthorized()

	const feedback = await getAllFeedback('v1')

	return { feedback }
}
