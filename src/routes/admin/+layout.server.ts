import { login, type User } from '#backend/user.js'
import { redirect } from '@sveltejs/kit'

export interface Data {
	user?: User
	userEmail?: string
}

export async function load({ url, route, cookies }): Promise<Data> {
	const user = await login(cookies)
	if (!user) {
		if (route.id === '/admin' || route.id === '/admin/register') {
			return {}
		} else {
			redirect(307, `/admin?from=${encodeURIComponent(url.pathname + url.search)}`)
		}
	}

	return {
		user,
		userEmail: user.email.endsWith('@dummy.qzk.pages.dev') ? undefined : user.email,
	}
}
