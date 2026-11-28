import { getAllFeedback, type DbFeedback } from '#backend/feedback.js'
import { error } from '@sveltejs/kit'

export interface Data {
	feedback: DbFeedback[]
}

export async function load({ parent }): Promise<Data> {
	const { userRoles } = await parent()
	if (!userRoles?.includes('admin')) error(401, 'Keine ausreichende Berechtigung')

	const feedback = await getAllFeedback('v1')

	return { feedback }
}
