<script module lang="ts">
	interface TurnstileApi {
		render(
			element: HTMLElement,
			options: {
				sitekey: string
				callback(token: string): void
				'expired-callback'(): void
				'error-callback'(): void
			},
		): string
		remove(widgetId: string): void
	}

	type TurnstileWindow = Window & { turnstile?: TurnstileApi }

	let turnstilePromise: Promise<TurnstileApi> | undefined

	function loadTurnstile() {
		const turnstileWindow = window as TurnstileWindow
		if (turnstileWindow.turnstile) {
			return Promise.resolve(turnstileWindow.turnstile)
		}

		if (!turnstilePromise) {
			turnstilePromise = new Promise((resolve, reject) => {
				let script = document.querySelector<HTMLScriptElement>(
					'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]',
				)
				const onLoad = () => {
					const api = (window as TurnstileWindow).turnstile
					if (api) resolve(api)
					else reject(new Error('Cloudflare Turnstile did not initialize'))
				}
				const onError = () => reject(new Error('Cloudflare Turnstile failed to load'))

				if (!script) {
					script = document.createElement('script')
					script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
					script.async = true
					script.defer = true
				}

				script.addEventListener('load', onLoad, { once: true })
				script.addEventListener('error', onError, { once: true })
				if (!script.isConnected) document.head.append(script)
			})
		}

		return turnstilePromise
	}
</script>

<script lang="ts">
	interface Props {
		sitekey: string
		token?: string
	}

	let { sitekey, token = $bindable('') }: Props = $props()

	function mountWidget(element: HTMLDivElement) {
		let widgetId: string | undefined
		let destroyed = false

		void loadTurnstile()
			.then(turnstile => {
				if (!destroyed) {
					widgetId = turnstile.render(element, {
						sitekey,
						callback(value) {
							token = value
						},
						'expired-callback'() {
							token = ''
						},
						'error-callback'() {
							token = ''
						},
					})
				}
			})
			.catch(error => console.error(error))

		return {
			destroy() {
				destroyed = true
				token = ''
				if (widgetId) (window as TurnstileWindow).turnstile?.remove(widgetId)
			},
		}
	}
</script>

<div class="cf-turnstile" use:mountWidget></div>
