import { listQuzEventsForSubmitter } from '#backend/event.ts'
import { unauthorized } from '#backend/permissions.ts'
import { login } from '#backend/user.ts'

export async function load() {
	const user = await login()
	if (!user) unauthorized()

	const myEvents = await listQuzEventsForSubmitter(user?.email)

	return { myEvents }
}
