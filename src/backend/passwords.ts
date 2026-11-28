import { PW_PEPPER } from '$app/env/private'

const ITERATIONS = 100_000 // Maximum allowed by Cloudflare Workers
const HASH_ALGO = 'SHA-256'
const KEY_LENGTH = 256 // bits

export function getSecureRandomToken() {
	return bufToHex(crypto.getRandomValues(new Uint8Array(128)).buffer)
}

function bufToHex(buffer: ArrayBufferLike): string {
	return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function hexToBuf(hex: string): Uint8Array<ArrayBuffer> {
	const bytes = new Uint8Array(hex.length / 2)
	for (let i = 0; i < hex.length; i += 2) {
		bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16)
	}
	return bytes
}

export async function hashPassword(password: string): Promise<string> {
	const encoder = new TextEncoder()
	const salt = crypto.getRandomValues(new Uint8Array(16))

	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		encoder.encode(password + PW_PEPPER),
		{ name: 'PBKDF2' },
		false,
		['deriveBits'],
	)

	const derivedBits = await crypto.subtle.deriveBits(
		{
			name: 'PBKDF2',
			salt,
			iterations: ITERATIONS,
			hash: HASH_ALGO,
		},
		keyMaterial,
		KEY_LENGTH,
	)

	return `${bufToHex(salt.buffer)}:${bufToHex(derivedBits)}`
}

export async function verifyPassword(
	storedHash: string,
	passwordAttempt: string,
): Promise<boolean> {
	const [saltHex, originalHashHex] = storedHash.split(':')
	if (!saltHex || !originalHashHex) return false

	const encoder = new TextEncoder()
	const salt = hexToBuf(saltHex)

	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		encoder.encode(passwordAttempt + PW_PEPPER),
		{ name: 'PBKDF2' },
		false,
		['deriveBits'],
	)

	const derivedBits = await crypto.subtle.deriveBits(
		{
			name: 'PBKDF2',
			salt: salt,
			iterations: ITERATIONS,
			hash: HASH_ALGO,
		},
		keyMaterial,
		KEY_LENGTH,
	)

	const attemptHashHex = bufToHex(derivedBits)

	// Constant-time comparison to prevent timing attacks
	if (attemptHashHex.length !== originalHashHex.length) return false
	let diff = 0
	for (let i = 0; i < attemptHashHex.length; i++) {
		diff |= attemptHashHex.charCodeAt(i) ^ originalHashHex.charCodeAt(i)
	}
	return diff === 0
}
