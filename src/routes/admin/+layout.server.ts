import { initAdminUsers, login } from '#backend/user.js'
import { redirect } from '@sveltejs/kit'

export interface Data {
	userName: string
	userRoles?: ('webmaster' | 'admin' | 'organizer' | 'userManager')[]
	userEmail?: string
}

export async function load({ request, url, route }): Promise<Data> {
	// only needs to run once in each environment to migrate the env variables to the DB
	await initAdminUsers()

	const user = await login(request)
	if (!user) {
		if (route.id === '/admin' || route.id === '/admin/register') {
			return { userName: '' }
		} else {
			redirect(307, `/admin?from=${encodeURIComponent(url.pathname + url.search)}`)
		}
	}

	return {
		userName: user.name,
		userRoles: user.roles,
		userEmail: user.email.endsWith('@dummy.qzk.pages.dev') ? undefined : user.email,
	}
}
