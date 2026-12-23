<script lang="ts">
	import { m } from '#lib/paraglide/messages.js'

	import type { FormValuesOrgaNotes } from '#lib/hooks/createEventPlanningDefaults.svelte.ts'

	interface Props {
		values: FormValuesOrgaNotes
	}

	let { values = $bindable() }: Props = $props()
</script>

<div class="section-title">{m.pf_personal_data_notes()}</div>
<textarea bind:value={values.orgaNotes} class="full-width"></textarea>

<style lang="scss">
	.section-title {
		font-weight: 600;
		font-size: 1.5rem;
		margin: 1.5rem 0 1rem 0;
	}

	textarea {
		background-color: white;
		border: 2px solid #aaa;
		font: inherit;
		font-size: 95%;
		margin: 0;
		padding: 10px 12px;
		border-radius: 15px;
		min-width: 50px;
		transition: border-color 0.2s;
		vertical-align: middle;

		&:hover,
		&:focus {
			border-color: var(--color-theme);
			outline: none;
		}
	}

	textarea {
		box-sizing: border-box;
		width: calc(100% - 7.4rem);

		@media (max-width: 33rem) {
			width: 100%;
		}
	}

	.full-width {
		width: 100% !important;
	}
</style>
