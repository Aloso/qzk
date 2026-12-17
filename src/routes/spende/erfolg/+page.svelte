<script lang="ts">
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale, localizeHref } from '#lib/paraglide/runtime.js'
	import { untrack } from 'svelte'
	import heartIcon from '../../../assets/heart.svg'
	import StickerOrderForm from './StickerOrderForm.svelte'

	let { data } = $props()
	const initialData = untrack(() => data)
	let locale = getLocale()
	let stickerOrdered = $state(initialData.stickerOrdered)
</script>

<svelte:head>
	<title>{m.donated_title()} | Queeres Zentrum Kassel</title>
</svelte:head>

<section>
	{#if locale === 'de'}
		<h1>Vielen <img alt="herz" src={heartIcon} class="heart" />-lichen Dank für deine Spende.</h1>
	{:else}
		<h1>Thank you for your donation.</h1>
	{/if}
	<p>
		{data.interval === 'once' ? m.donated_once_description() : m.donated_regularly_description()}
	</p>

	{#if data.paymentStatus !== 'paid'}
		<p class="payment-unfinished">
			{m.donated_processing()}
		</p>
	{/if}

	{#if data.interval !== 'once'}
		{#if locale === 'de'}
			<p>
				Deine Spende wird <b>{data.interval === 'month' ? 'monatlich' : 'jährlich'}</b> abgebucht.
				Du kannst sie jederzeit kündigen, indem du uns eine E-Mail an
				<a href="mailto:spenden@queereszentrumkassel.de">spenden@QueeresZentrumKassel.de</a>
				schickst. Du kannst auch das <a href={localizeHref('/kontakt')}>Kontaktformular</a> nutzen.
			</p>
		{:else}
			<p>
				Your donation is withdrawn
				<b>{data.interval === 'month' ? 'every month' : 'every 12 months'}</b>. You can cancel
				anytime by sending an email to
				<a href="mailto:spenden@queereszentrumkassel.de">spenden@QueeresZentrumKassel.de</a>. You
				can also use the <a href={localizeHref('/kontakt')}>contact form</a>.
			</p>
		{/if}
	{/if}

	<h2>{m.donated_sticker()}</h2>

	{#if stickerOrdered}
		<p class="sticker-ordered">{m.donated_sticker_done_previously()}</p>
	{:else}
		<p>{m.donated_sticker_thank_you()}</p>
		<StickerOrderForm
			sessionId={initialData.sessionId}
			name={initialData.name}
			address={initialData.address}
			onordered={() => (stickerOrdered = true)}
		/>
	{/if}

	<h2>{m.donated_receipt()}</h2>
	<p>{m.donated_receipt_help()}</p>
</section>

<style lang="scss">
	section {
		max-width: 44rem;
		margin: 0 auto;
	}

	.heart {
		height: 1em;
		vertical-align: -0.1em;
	}

	.payment-unfinished,
	.sticker-ordered {
		background-color: #e7ffe7;
		border: 1px solid #c7f1c7;
		padding: 0.5rem 1rem;
		border-radius: 10px;
	}

	.payment-unfinished {
		font-size: 1rem;
	}
</style>
