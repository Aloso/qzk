import { error, type Cookies } from '@sveltejs/kit'

interface Credentials {
	user: string
	password: string
}

export function getCredentials(cookies: Cookies): Credentials | undefined {
	const cookie = cookies.get('_qzkCred')
	if (!cookie) return
	const match = atob(cookie).match(/^(?<user>[^@]*?)@(?<password>.*)$/)
	if (!match) {
		return
	}

	const { user, password } = match.groups!
	return { user, password }
}

export function formDataText(formData: FormData, name: string): string | undefined {
	const value = formData.get(name)
	if (!value) return
	if (value instanceof File) error(400, 'Unexpected file upload')
	return value.replaceAll('\r\n', '\n')
}
