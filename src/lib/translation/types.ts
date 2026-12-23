export interface TranslatePart {
	text: string
	html?: boolean
}

export interface TranslateResult {
	text: string
	html: boolean
}

export type TranslationError =
	'TOO_MANY_REQUESTS' | 'QUOTA_EXCEEDED' | 'CONTENT_TOO_LARGE' | 'INTERNAL'
