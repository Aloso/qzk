import { escapeHtml, sanitizeHtmlPlain } from '#lib/utils/sanitize.js'
import { DEEPL_API_KEY } from '$app/env/private'
import { error } from '@sveltejs/kit'

export interface TranslationPart {
	text: string
	html?: boolean
}

export interface TranslationResult {
	text: string
	html: boolean
}

export async function translateParts(
	parts: TranslationPart[],
	sourceLang: 'de' | 'en' | undefined,
	targetLang: 'de' | 'en',
): Promise<TranslationResult[]> {
	const totalLength = parts.reduce((total, part) => total + part.text.length, 0)
	if (totalLength > 10_000 || parts.length > 10) {
		error(413, 'Translation request is too large')
	}

	const response = await fetch('https://api-free.deepl.com/v2/translate', {
		method: 'POST',
		headers: {
			Authorization: `DeepL-Auth-Key ${DEEPL_API_KEY}`,
			'User-Agent': 'QueeresZentrumKassel/1.0.0',
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			text: parts.map(part => (part.html ? part.text : escapeHtml(part.text))),
			source_lang: sourceLang,
			target_lang: targetLang,
			tag_handling: 'html',
			tag_handling_version: 'v2',
		}),
	})

	if (!response.ok) {
		error(response.status, 'Translation request failed')
	}

	const body = (await response.json()) as { translations: { text: string }[] }
	if (body.translations.length !== parts.length) {
		error(502, 'Translation response was incomplete')
	}

	return body.translations.map((translation, index) => ({
		text: parts[index].html ? translation.text : sanitizeHtmlPlain(translation.text),
		html: !!parts[index].html,
	}))
}
