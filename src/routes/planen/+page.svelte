<script lang="ts">
	import type { LimitedQuzEvent } from '#backend/event.ts'
	import CalendarView from '#lib/components/calendar/CalendarView.svelte'
	import EventViewSmall from '#lib/components/events/EventViewSmall.svelte'
	import SubmittedList from '#lib/components/events/SubmittedList.svelte'
	import PlanningForm from '#lib/components/planning-form/PlanningForm.svelte'
	import StaticPage from '#lib/components/StaticPage.svelte'
	import StaticPageHeader from '#lib/components/StaticPageHeader.svelte'
	import { narrowTimesToDraft } from '#lib/events/intersections.js'
	import type { Time } from '#lib/events/types.js'
	import { createEventPlanningDefaults } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { createSubmittedDrafts } from '#lib/hooks/createSubmittedDrafts.svelte.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale, localizeHref } from '#lib/paraglide/runtime.js'
	import { browser } from '$app/env'
	import { goto } from '$app/navigation'
	import { onMount } from 'svelte'
	import {
		createDraftEvent,
		listPublicEvents,
		type QuzEventDraft,
	} from '../veranstaltungen/events.remote'

	let { data } = $props()

	let preselectedDate =
		browser && window.location.search
			? new URLSearchParams(window.location.search).get('date')
			: null

	type Status = { type: 'ready' } | { type: 'submitting' } | { type: 'error'; message: string }

	let status = $state<Status>({ type: 'ready' })
	const defaults = createEventPlanningDefaults({ preselectedDate })
	const submittedDrafts = createSubmittedDrafts()

	async function onSubmit(event: QuzEventDraft) {
		status = { type: 'submitting' }
		try {
			const { id } = await createDraftEvent(event)
			const locale = getLocale()

			const date = new Date().toLocaleString(locale, {
				timeZone: 'Europe/Berlin',
				month: locale === 'de' ? 'numeric' : 'short',
				day: 'numeric',
				hour: '2-digit',
				minute: '2-digit',
			})
			submittedDrafts.add(id, `${date} - ${event.titleDe}`)
			goto(localizeHref('/veranstaltungen/' + encodeURIComponent(id)))
		} catch (e) {
			status = { type: 'error', message: e instanceof Error ? e.message : m.error() }
		}
	}

	let planningForm = $state<PlanningForm>()
	let events = $state<LimitedQuzEvent[]>()
	let draftTimes = $state<Time[]>()
	let showDate = $state(new Date())

	let intersecting = $derived.by(() => {
		if (!events || !draftTimes) return []

		return events
			.flatMap<LimitedQuzEvent>(event => {
				const time = narrowTimesToDraft(event.times, draftTimes!)

				if (time.length === 0) return []

				return [{ ...event, time, allTimes: event.times }]
			})
			.sort((a, b) => +a.times[0].start - +b.times[0].start)
	})

	onMount(() => {
		loadEvents()
	})

	async function loadEvents() {
		events = await listPublicEvents()
		events.sort((a, b) => (a.times[0]?.start.getTime() ?? 0) - (b.times[0]?.start.getTime() ?? 0))
	}
</script>

<StaticPageHeader {...data} />
<StaticPage {data} />

<hr />

<SubmittedList items={submittedDrafts.items} />

<h2>{m.plan_event_title()}</h2>

<div class="form-layout">
	<div class="form-left">
		<PlanningForm
			defaults={defaults.values}
			{onSubmit}
			onTimeChange={time => {
				draftTimes = time
				showDate = new Date(time[0].start)
			}}
			{status}
			bind:this={planningForm}
		/>

		{#if intersecting.length > 0}
			<h3>
				{m.plan_event_conflicts({ count: intersecting.length })}
			</h3>
			<p>{m.plan_event_check_conflicts()}</p>
			<div class="event-container">
				{#each intersecting as event (event.id)}
					<EventViewSmall {event} openInNewTab />
				{/each}
				<div></div>
				<div></div>
			</div>
		{/if}
	</div>

	{#if events}
		<div class="calendar">
			<h2 class="sidebar-title">{m.plan_event_calendar()}</h2>

			<CalendarView
				{events}
				{showDate}
				{draftTimes}
				onClickDay={day => planningForm?.clickCalendarDay(day)}
			/>
		</div>
	{/if}
</div>

<style lang="scss">
	@use '../vars';

	.form-layout {
		display: flex;
		gap: 2rem 3rem;
		align-items: flex-start;

		.form-left {
			flex-grow: 1;
			max-width: 46rem;
		}

		@media (max-width: vars.$BREAKPOINT_XXL) {
			flex-direction: column;

			.form-left {
				width: 100%;
			}
		}
	}

	.sidebar-title {
		font-size: 1.33rem;
		font-weight: 600;
		margin: 1em 0;
		font-family: inherit;

		&:first-child {
			margin-top: 0;
		}
	}

	.calendar {
		width: 21rem;
		flex-grow: 0;
		flex-shrink: 1;
		box-sizing: border-box;

		@media (max-width: vars.$BREAKPOINT_XXL) {
			width: 100%;
			max-width: 27rem;
		}
	}

	.event-container {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1rem 0 0 0;
	}
</style>
