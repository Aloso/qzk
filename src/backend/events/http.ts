import { error, type Cookies } from '@sveltejs/kit'
import { parseState } from './event'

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

export function queryKey(receiver: Request | URLSearchParams) {
	if (receiver instanceof Request) {
		receiver = new URL(receiver.url).searchParams
	}
	return receiver.get('key') ?? undefined
}

export function queryState(receiver: Request | URLSearchParams) {
	if (receiver instanceof Request) {
		receiver = new URL(receiver.url).searchParams
	}
	const state = receiver.get('state')
	if (!state) return
	return parseState(state)
}

export function queryNumber(params: URLSearchParams, name: string) {
	const value = params.get(name)
	if (value == null) return
	if (Number.isNaN(value)) {
		error(400, `Bad query parameter ${name}`)
	}
	return +value
}

export function formDataText(formData: FormData, name: string): string | undefined {
	const value = formData.get(name)
	if (!value) return
	if (value instanceof File) error(400, 'Unexpected file upload')
	return value.replaceAll('\r\n', '\n')
}
