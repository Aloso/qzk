import { translate as translateRemote } from '../../routes/api/translate.remote'
import type { TranslatePart, TranslateResult, TranslationError } from './types'

export async function translate(
	parts: TranslatePart[],
	source_lang: 'de' | 'en' | undefined,
	target_lang: 'de' | 'en',
): Promise<TranslateResult[] | TranslationError> {
	try {
		return await translateRemote({ parts, source_lang, target_lang })
	} catch {
		return 'INTERNAL'
	}
}
