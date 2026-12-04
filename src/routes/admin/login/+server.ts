import { getUserWithPassword } from '#backend/user.js'
import { redirect } from '@sveltejs/kit'
import * as z from 'zod'

const loginSchema = z.object({
	user: z.string(),
	password: z.string(),
	redirectTo: z
		.string()
		.regex(/|^\/[^/]/) // empty, or starts with '/', but doesn't start with '//'
		.optional(),
})

export async function POST({ request, cookies }): Promise<Response> {
	const formData = await request.formData()
	const { redirectTo, ...credentials } = loginSchema.parse(Object.fromEntries(formData.entries()))

	if (
		!credentials.user ||
		!credentials.password ||
		!(await getUserWithPassword(credentials.user, credentials.password))
	) {
		const redirectParam = redirectTo ? `&from=${encodeURIComponent(redirectTo)}` : ''
		redirect(303, '/admin?m=loginFailed' + redirectParam)
	}

	const cookieString = btoa(`${credentials.user}@${credentials.password}`).replaceAll('=', '')
	cookies.set('_qzkCred', cookieString, {
		httpOnly: true,
		secure: true,
		sameSite: 'strict',
		path: '/',
	})
	redirect(303, redirectTo || '/admin/welcome')
}
