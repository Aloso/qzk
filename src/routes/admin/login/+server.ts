import { verifyCredentials } from '#backend/events/http.js'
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

export async function POST({ request }): Promise<Response> {
	const formData = await request.formData()
	const { redirectTo, ...credentials } = loginSchema.parse(Object.fromEntries(formData.entries()))

	if (
		!credentials.user ||
		!credentials.password ||
		(await verifyCredentials(credentials)) === null
	) {
		const redirectParam = redirectTo ? `&from=${encodeURIComponent(redirectTo)}` : ''
		redirect(303, '/admin?m=loginFailed' + redirectParam)
	}

	const cookieString = btoa(`${credentials.user}@${credentials.password}`).replaceAll('=', '')

	return new Response(null, {
		status: 303,
		headers: {
			Location: redirectTo || '/admin/welcome',
			'Set-Cookie': `_qzkCred=${cookieString}; HttpOnly; Secure; SameSite=Strict; Path=/`,
		},
	})
}
