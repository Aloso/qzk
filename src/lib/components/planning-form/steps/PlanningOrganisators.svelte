<script lang="ts">
	import Insert from '#lib/components/Insert.svelte'
	import type { FormValuesOrganisator } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'

	interface Props {
		values: FormValuesOrganisator
		valid: boolean
	}

	let { values = $bindable(), valid = $bindable() }: Props = $props()
	let websiteValid = $derived(
		values.organizerWebsite === '' || /^https?:\/\//.test(values.organizerWebsite),
	)

	$effect(() => {
		valid = websiteValid
	})
</script>

<div class="section-title">{m.pf_organisators()}</div>
<p>{m.pf_organisators_description()}</p>
<p class="optional">{m.pf_optionals()}</p>

<label>
	<em>{m.pf_organisators_name()}</em>
	<input type="text" bind:value={values.organizerName} />
</label>
<label>
	<em>{m.pf_organisators_email()}</em>
	<input type="text" bind:value={values.organizerEmail} />
</label>
<label>
	<em>{m.pf_organisators_phone()}</em>
	<input type="text" bind:value={values.organizerPhone} />
</label>
<label>
	<em>{m.pf_organisators_website()}</em>
	<input type="text" bind:value={values.organizerWebsite} />
	{#if !websiteValid}
		<div class="error">
			<Insert template={m.pf_organisators_website_invalid()}>
				{#snippet placeholder(type, content)}
					{#if type === 'b'}
						<b>{content}</b>
					{/if}
				{/snippet}
			</Insert>
		</div>
	{/if}
</label>

<style lang="scss">
	.section-title {
		font-weight: 600;
		font-size: 1.5rem;
		margin: 1.5rem 0 1rem 0;
	}

	input:not([type='checkbox']) {
		margin: 0;
		min-width: 50px;
		vertical-align: middle;
	}

	input[type='text'] {
		box-sizing: border-box;
		width: calc(100% - 5.4rem);
	}

	label {
		display: block;
		margin: 0.75rem 0;
		transition: color 0.2s;

		&:hover {
			color: var(--color-theme);
		}
	}

	em {
		font-style: normal;
		display: inline-block;
		width: 5rem;
		padding: 10px 0;
	}

	p {
		margin: 1rem 0;
		font-size: 93%;

		&.optional {
			color: green;
		}
	}

	.error {
		color: darkred;
		font-size: 93%;
	}
</style>
