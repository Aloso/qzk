import { defineEnvVars } from '@sveltejs/kit/env'

export const variables = defineEnvVars({
	ALGOLIA_APP_ID: {},
	ALGOLIA_API_KEY: {},
	DEEPL_API_KEY: {},
	TURNSTILE_SECRET_KEY_DONATIONS: {},

	STRIPE_SECRET_KEY: {},

	PW_PEPPER: {},

	CONTACT_FORM_RECIPIENT: { static: true },
	SMTP_USERNAME: { static: true },
	SMTP_PASSWORD: { static: true },
	SMTP_HOST: { static: true },
})
