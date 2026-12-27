<script lang="ts">
	interface Props {
		interval: 'once' | 'month' | 'year'
		amount: number
		captchaToken: string
		primary?: boolean
	}

	let { interval, amount, captchaToken, primary }: Props = $props()

	function formatEuro(amount: number | null) {
		return new Intl.NumberFormat(undefined, {
			style: 'currency',
			currencyDisplay: 'name',
			trailingZeroDisplay: 'stripIfInteger',
			currency: 'EUR',
			maximumFractionDigits: 2,
		}).format(amount ?? 0)
	}
</script>

<form method="post" action="/spende/checkout" class={{ hidden: !amount }}>
	<input type="hidden" name="interval" value={interval} />
	<input type="hidden" name="amount" value={amount} />
	<input type="hidden" name="cf-turnstile-response" value={captchaToken} />

	<button
		type="submit"
		class={{ large: true, primary, secondary: !primary, glitter: primary }}
		disabled={!captchaToken}
	>
		{interval === 'once' ? 'Einmalig' : interval === 'month' ? 'Monatlich' : 'Jährlich'}
		<b>{formatEuro(amount)}</b> spenden
	</button>
</form>

<style lang="scss">
	form {
		text-align: center;
	}

	button {
		display: block;
		width: 100%;
		line-height: 1.5;
		font-size: 1.166666667rem;

		@media (max-width: 34rem) {
			font-size: 1.08rem;
		}
	}

	.hidden {
		visibility: hidden;
	}
</style>
