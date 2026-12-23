import { translateParts } from '#backend/translation.ts'
import type { TranslationError, TranslatePart, TranslateResult } from '#lib/translation/types.ts'
import { command } from '$app/server'
import { isHttpError } from '@sveltejs/kit'
import * as z from 'zod'

const translationSchema = z.object({
	parts: z.array(
		z.object({
			text: z.string(),
			html: z.boolean().optional(),
		}),
	),
	source_lang: z.enum(['de', 'en']).optional(),
	target_lang: z.enum(['de', 'en']),
})

export const translate = command(
	translationSchema,
	async ({ parts, source_lang, target_lang }): Promise<TranslateResult[] | TranslationError> => {
		try {
			return await translateParts(parts as TranslatePart[], source_lang, target_lang)
		} catch (cause) {
			if (isHttpError(cause)) {
				if (cause.status === 429) return 'TOO_MANY_REQUESTS'
				if (cause.status === 456) return 'QUOTA_EXCEEDED'
				if (cause.status === 413) return 'CONTENT_TOO_LARGE'
			}
			return 'INTERNAL'
		}
	},
)
