import { getCredentials, verifyCredentials } from '#backend/events/http.ts'
import { redirect } from '@sveltejs/kit'

export interface Data {
	username: string
	userRole?: 'admin' | 'organizer'
}

export async function load({ request, url, route }): Promise<Data> {
	const credentials = getCredentials(request)
	if (!credentials || !verifyCredentials(credentials)) {
		if (route.id === '/admin') {
			return { username: '' }
		} else {
			redirect(307, `/admin?from=${encodeURIComponent(url.pathname + url.search)}`)
		}
	}

	return {
		username: credentials.user,
		userRole: 'admin',
	}
}
