<script lang="ts">
	import PlanningOrgaNotes from './steps/PlanningOrgaNotes.svelte'

	import { getOrganizer, getPlace } from '#lib/utils/eventDraft.ts'

	import type { QuzEvent } from '#backend/event.ts'
	import type { Time } from '#lib/events/types.js'
	import type { FormValues } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { onMount, untrack } from 'svelte'
	import PlanningDecoration from './steps/PlanningDecoration.svelte'
	import PlanningDescription from './steps/PlanningDescription.svelte'
	import PlanningOrganisators from './steps/PlanningOrganisators.svelte'
	import PlanningPersonalInfo from './steps/PlanningPersonalInfo.svelte'
	import PlanningPlace from './steps/PlanningPlace.svelte'
	import PlanningTime from './steps/PlanningTime.svelte'

	interface Props {
		defaults: FormValues
		onSubmit: (event: Omit<QuzEvent, 'id' | 'state'>) => void

		status: { type: 'ready' | 'submitting' } | { type: 'error'; message: string; missing?: boolean }
	}

	let { defaults, onSubmit, status }: Props = $props()

	let values = $state(untrack(() => $state.snapshot(defaults)))
	let valid = $state([false, false, false, false, false, false])
	let editedRemotely = $state(false)

	let lastSeen = untrack(() => JSON.stringify(defaults))

	$effect(() => {
		const current = JSON.stringify(defaults) // liest alle Felder, auch verschachtelte
		if (current !== lastSeen) {
			lastSeen = current
			editedRemotely = true
		}
	})

	onMount(() => {
		const submitterData = localStorage.getItem('submitterData')
		if (submitterData) {
			const { name, email } = JSON.parse(submitterData)
			if (values.yourName === '') values.yourName = name
			if (values.yourEmail === '') values.yourEmail = email
		}
	})

	function submitForm(ev: SubmitEvent) {
		ev.preventDefault()

		onSubmit({
			titleDe: values.titleDe,
			titleEn: values.titleEn,
			summaryDe: values.summaryDe,
			summaryEn: values.summaryEn,
			descDe: values.descDe,
			descEn: values.descEn,
			times: values.times.filter((time): time is Time => !!time.start),
			place: getPlace(values),
			organizer: getOrganizer(values),
			website: values.website === '' ? undefined : values.website,
			pictureUrl: values.pictureUrl === '' ? undefined : values.pictureUrl,
			tags: [],
			submitter: {
				name: values.yourName,
				email: values.yourEmail,
			},
			orgaNotes: values.orgaNotes === '' ? undefined : values.orgaNotes,
			decoration: {
				colors: [values.color1, values.color2],
				blendImage: values.blendImage,
			},
			rngStart: 0,
			rngEnd: 0,
		})
	}
</script>

<form onsubmit={submitForm} class="profesh-form">
	<div class="mainbar">
		<div class="section-title">Name und Beschreibung</div>
		<PlanningDescription bind:values bind:valid={valid[0]} professional />
		<PlanningOrgaNotes bind:values />
	</div>
	<div class="sidebar">
		<PlanningPlace bind:values bind:valid={valid[1]} professional />
		<PlanningTime bind:values bind:valid={valid[2]} />
		<PlanningOrganisators bind:values bind:valid={valid[3]} />
		<PlanningPersonalInfo bind:values bind:valid={valid[4]} professional />
		<PlanningDecoration bind:values bind:valid={valid[5]} />
	</div>
	<div class="bottom">
		{#if editedRemotely}
			<div class="editWarning">
				<strong>Warnung</strong>: Die Veranstaltung wurde woanders bearbeitet. Wenn du speicherst,
				gehen diese Änderungen verloren.
			</div>
		{/if}

		{#if status.type === 'submitting'}
			<p>Wird gespeichert...</p>
		{:else if status.type === 'error'}
			<p class="error">{status.message}</p>
		{:else}
			<p>Veranstaltung in Bearbeitung</p>
		{/if}

		<button
			type="submit"
			class="submit-button primary"
			disabled={status.type === 'error' && status.missing}
		>
			Speichern
		</button>
	</div>
</form>

<style lang="scss">
	@use '../../../routes/vars';

	.profesh-form {
		display: grid;
		grid-template: 'main side' 'bottom bottom' / 2fr 1fr;
		gap: 0 3rem;

		@media (max-width: vars.$BREAKPOINT_XXL) {
			grid-template: 'main' 'side' 'bottom' / 1fr;
		}
	}

	.section-title {
		font-weight: 600;
		font-size: 1.5rem;
		margin: 1.5rem 0 1rem 0;
	}

	.mainbar {
		grid-area: main;
		width: 2fr;
		max-width: 46rem;
	}

	.sidebar {
		grid-area: side;
		width: 1fr;
		max-width: 46rem;
	}

	.editWarning {
		flex-basis: 100%;
		border-bottom: 1px solid #0005;
		padding-bottom: 1rem;
	}

	.bottom {
		grid-area: bottom;
		display: flex;
		gap: 1rem;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		margin-top: 1rem;
		border-radius: 1rem;
		background-color: #fff9c8;
		border: 1px solid #f0e587;
		padding: 1rem;
		min-height: calc(4rem + 4px);
		box-sizing: border-box;

		p {
			font-size: 1rem;
			margin: 0;
			flex-grow: 1;
		}

		.error {
			color: #790303;
			white-space: pre-wrap;
		}
	}
</style>
