<script lang="ts">
	import { m } from '#lib/paraglide/messages.js'
	import { untrack } from 'svelte'
	import { saveStickerAddress } from './stickerOrder.remote'

	interface Address {
		line1: string | null
		line2: string | null
		postal_code: string | null
		city: string | null
		country: string | null
	}

	interface Props {
		sessionId: string
		name?: string
		address?: Address | null
		onordered: () => void
	}

	let { sessionId, name, address, onordered }: Props = $props()
	const initialValues = untrack(() => ({ sessionId, name, address }))
	let errorMessage = $state('')
	const hasGermanPaymentAddress =
		initialValues.address?.country === 'DE' &&
		!!initialValues.name &&
		!!initialValues.address.line1 &&
		!!initialValues.address.postal_code &&
		!!initialValues.address.city
	let usePaymentAddress = $state(hasGermanPaymentAddress)
	let stickerName = $state(hasGermanPaymentAddress ? (initialValues.name ?? '') : '')
	let line1 = $state(hasGermanPaymentAddress ? (initialValues.address?.line1 ?? '') : '')
	let line2 = $state(hasGermanPaymentAddress ? (initialValues.address?.line2 ?? '') : '')
	let postalCode = $state(hasGermanPaymentAddress ? (initialValues.address?.postal_code ?? '') : '')
	let city = $state(hasGermanPaymentAddress ? (initialValues.address?.city ?? '') : '')

	async function submit(event: SubmitEvent) {
		event.preventDefault()
		errorMessage = ''
		try {
			await saveStickerAddress({
				sessionId: initialValues.sessionId,
				usePaymentAddress,
				name: stickerName,
				line1,
				line2,
				postal_code: postalCode,
				city,
			})
			onordered()
		} catch {
			errorMessage = m.donated_sticker_order_failed()
		}
	}
</script>

<form onsubmit={submit}>
	{#if hasGermanPaymentAddress}
		<label class="payment-address-option">
			<input type="checkbox" bind:checked={usePaymentAddress} />
			{m.donated_sticker_use_payment_address()}
		</label>
	{/if}
	{#if usePaymentAddress && hasGermanPaymentAddress}
		<address>
			{#if initialValues.name}{initialValues.name}<br />{/if}
			{initialValues.address?.line1}
			{#if initialValues.address?.line2}<br />{initialValues.address.line2}{/if}<br />
			{initialValues.address?.postal_code}
			{#if initialValues.address?.city}
				{initialValues.address.city}{/if}<br />
			{m.donated_sticker_germany()}
		</address>
	{:else}
		<label>
			{m.donated_sticker_name()}
			<input bind:value={stickerName} autocomplete="name" required />
		</label>
		<label>
			{m.donated_sticker_street()}
			<input bind:value={line1} autocomplete="address-line1" required />
		</label>
		<label>
			{m.donated_sticker_street_extra()}
			<input bind:value={line2} autocomplete="address-line2" />
		</label>
		<div class="address-row">
			<label>
				{m.donated_sticker_postal_code()}
				<input
					bind:value={postalCode}
					autocomplete="postal-code"
					inputmode="numeric"
					minlength="5"
					maxlength="5"
					oninput={event => (postalCode = event.currentTarget.value.replace(/\D/g, '').slice(0, 5))}
					required
				/>
			</label>
			<label>
				{m.donated_sticker_city()}
				<input bind:value={city} autocomplete="address-level2" required />
			</label>
		</div>
	{/if}
	{#if errorMessage}
		<p class="error" role="alert">{errorMessage}</p>
	{/if}
	<button type="submit" disabled={!!saveStickerAddress.pending}>
		{saveStickerAddress.pending ? m.donated_sticker_ordering() : m.donated_sticker_order()}
	</button>
</form>

<p>{m.donated_sticker_note()}</p>

<style lang="scss">
	@use 'sass:color';
	@use '../../../routes/vars.scss' as vars;

	form {
		box-sizing: border-box;
		width: 100%;
		margin-block: 1.5rem;
		padding: 1.25rem;
		border: 2px solid vars.$COLOR_T2;
		border-radius: 0.5rem;
		background: color.adjust(vars.$COLOR_T1, $lightness: 7%);

		> :first-child {
			margin-top: 0;
		}
	}

	label {
		display: block;
		margin-block: 1rem;
	}

	.payment-address-option {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin-block: 0.5rem;
	}

	input {
		box-sizing: border-box;
		display: block;
		width: 100%;
		margin-top: 0.35rem;
		padding: 0.6rem 0.75rem;
		border: 1px solid #888;
		border-radius: 0.25rem;
		font: inherit;
	}

	input[type='checkbox'] {
		flex: 0 0 auto;
		width: 1.1rem;
		height: 1.1rem;
		margin: 0;
		accent-color: var(--color-theme);
	}

	address {
		margin-block: 1rem;
		font-style: normal;
	}

	.address-row {
		display: grid;
		grid-template-columns: minmax(8rem, 1fr) 2fr;
		gap: 1rem;

		> label {
			margin-block: 0;
		}
	}

	button {
		padding: 0.65rem 1rem;
		margin-top: 1.5rem;
		border: 0;
		border-radius: 0.35rem;
		background: var(--color-theme);
		color: white;
		font: inherit;
		cursor: pointer;

		&:disabled {
			cursor: wait;
			opacity: 0.7;
		}
	}

	.error {
		color: #b42318;
		font-size: 1rem;
	}

	@media (max-width: 480px) {
		.address-row {
			grid-template-columns: 1fr;
		}
	}
</style>
