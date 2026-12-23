<script lang="ts">
	import type { LimitedQuzEvent, QuzEvent } from '#backend/event.ts'
	import { getInBetween } from '#lib/events/intersections.js'
	import type { Time } from '#lib/events/types.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale, localizeHref } from '#lib/paraglide/runtime.js'
	import { formatPlaceWithRoom } from '#lib/utils/formatData.ts'
	import { browser } from '$app/env'

	interface Props {
		day: Date
		allEvents: (LimitedQuzEvent & { allTimes?: QuzEvent['times'] })[]
		onClose: () => void
		onChangeDay: (day: Date) => void
	}

	let { day, allEvents, onClose, onChangeDay }: Props = $props()
	let locale = getLocale()
	let dialog = $state<HTMLDialogElement>()

	let hourCycle = browser ? new Intl.Locale(navigator.language).getHourCycles?.()[0] : undefined

	let { dayStart, dayEnd } = $derived.by(() => {
		const year = day.getFullYear()
		const month = day.getMonth()
		const date = day.getDate()
		const dayStart = +new Date(year, month, date)
		const dayEnd = +new Date(year, month, date + 1)

		return { dayStart, dayEnd }
	})

	let dayEvents = $derived(
		allEvents
			.map(event => {
				const time = getInBetween(event.allTimes ?? event.times, dayStart, dayEnd)

				return { ...event, time }
			})
			.filter(e => e.time.length > 0),
	)

	function formatTimes(time: Time) {
		switch (time.variant) {
			case 'day':
			case 'day-range':
				return undefined
			case 'time':
				return formatTime(time.start)
			case 'time-range':
				return `${formatTime(time.start)}\u{2009}–\u{2009}${formatTime(time.end)}`
		}
	}

	function changeDay(offset: number) {
		const nextDay = new Date(day)
		nextDay.setDate(nextDay.getDate() + offset)
		onChangeDay(nextDay)
	}

	function formatTime(d: Date) {
		const time = d.toLocaleTimeString(locale, {
			timeZone: 'Europe/Berlin',
			hour: locale === 'en' ? 'numeric' : '2-digit',
			minute: '2-digit',
			hourCycle: hourCycle as 'h11' | 'h12' | 'h23' | 'h24' | undefined,
		})
		return locale === 'en' && hourCycle !== 'h23' ? time.replace(':00', '') : time
	}
</script>

<dialog
	class="day-detail"
	closedby="closerequest"
	bind:this={dialog}
	{@attach el => el.showModal()}
	onclick={event => {
		if (event.target === event.currentTarget) {
			event.preventDefault()
			event.stopPropagation()
			event.currentTarget.close()
		}
	}}
	onclose={onClose}
>
	<div class="top">
		<button
			type="button"
			class="day-nav"
			onclick={() => changeDay(-1)}
			aria-label={m.actions_back()}
			title={m.actions_back()}
		>
			<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
				<path d="m15 18-6-6 6-6" />
			</svg>
		</button>
		<h2 aria-live="polite">
			{day.toLocaleDateString(locale, {
				day: 'numeric',
				month: 'long',
				weekday: 'long',
			})}
		</h2>
		<button
			type="button"
			class="day-nav"
			onclick={() => changeDay(1)}
			aria-label={m.actions_next()}
			title={m.actions_next()}
		>
			<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
				<path d="m9 18 6-6-6-6" />
			</svg>
		</button>
	</div>
	<ul class="event-list">
		{#each dayEvents as event (event.id)}
			<li style="--badge-bg: oklch(0.65 0.15 {event.decoration?.colors[1] ?? '#db71dd'})">
				<a href={localizeHref(`/veranstaltungen/${event.id}`)} class="title"
					>{locale === 'de' ? event.titleDe : (event.titleEn ?? event.titleDe)}</a
				>
				{#if locale === 'de' ? event.summaryDe : (event.summaryEn ?? event.summaryDe)}
					<div class="summary">
						{locale === 'de' ? event.summaryDe : (event.summaryEn ?? event.summaryDe)}
					</div>
				{/if}
				<div class="metadata">
					{[formatPlaceWithRoom(event.place), formatTimes(event.time[0])]
						.filter(s => s !== undefined)
						.join(' · ')}
				</div>
			</li>
		{:else}
			<div class="empty">{m.home_no_events_on_day()}</div>
		{/each}
	</ul>
	<div class="bottom">
		<a
			class="plan-button"
			href={localizeHref(`/planen?date=${encodeURIComponent(day.toISOString())}`)}
		>
			{m.home_add_event()}
		</a>
		<button
			type="button"
			class="close-button"
			onclick={() => dialog?.close()}
			aria-label={m.actions_close()}
			title={m.actions_close()}>{m.actions_close()}</button
		>
	</div>
</dialog>

<style lang="scss">
	@use '../../../routes/mixins';

	.day-detail {
		box-sizing: border-box;
		border-radius: 30px;
		overflow: hidden;
		width: min(34rem, calc(100vw - 2rem));
		height: min(28rem, calc(100dvh - 2rem));
		max-height: calc(100dvh - 2rem);
		display: flex;
		flex-direction: column;
		padding: 0;
		color: inherit;
		@include mixins.dialog;
	}

	.top {
		display: grid;
		grid-template-columns: 2rem minmax(0, 1fr) 2rem;
		align-items: center;
		gap: 0.75rem;
		min-height: 3rem;
		padding: 0.5rem 1rem;

		h2 {
			font-family: inherit;
			font-weight: 600;
			font-size: 1.2rem;
			line-height: 1.3;
			margin: 0;
			text-align: center;
		}

		.day-nav {
			display: grid;
			place-items: center;
			border: none;
			box-sizing: border-box;
			width: 2rem;
			height: 2rem;
			flex: 0 0 auto;
			padding: 0;
			background-color: transparent;
			border-radius: 50%;
			font: inherit;
			line-height: 1;
			color: #444;
			cursor: pointer;

			svg {
				width: 1.25rem;
				height: 1.25rem;
				fill: none;
				stroke: currentColor;
				stroke-width: 2;
				stroke-linecap: round;
				stroke-linejoin: round;
			}

			&:hover {
				background-color: #eee;
			}

			&:focus-visible {
				outline-color: var(--color-theme);
			}
		}
	}

	.event-list {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		list-style: none;
		margin: 0;
		padding: 1rem;
		font-size: 1rem;
		overflow: auto;
		flex-grow: 1;

		li {
			position: relative;
			padding-left: 15px;

			&::before {
				content: '';
				position: absolute;
				left: 0;
				top: 7px;
				width: 5px;
				bottom: 3px;
				border-radius: 5px;
				background-color: var(--badge-bg);
			}
		}

		.title {
			font-size: 1.1rem;
			font-weight: 600;
			color: #333;
			text-decoration-color: transparent;

			&:hover,
			&:focus {
				color: var(--color-link);
				text-decoration-color: var(--color-accent);
			}
		}

		.summary {
			display: -webkit-box;
			-webkit-box-orient: vertical;
			-webkit-line-clamp: 2;
			line-clamp: 2;
			overflow: hidden;
			line-height: 1.35;
			margin-top: 0.2rem;
		}

		.metadata {
			color: #777;
			font-size: 0.85rem;
			line-height: 1.3;
			margin-top: 0.25rem;
		}
	}

	.empty {
		color: #777;
	}

	.bottom {
		padding: 1rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.5rem;

		.close-button {
			flex: 0 0 auto;
			padding: 8px 12px;
			border: 2px solid var(--color-theme);
			border-radius: 10px;
			font: inherit;
			background-color: var(--color-theme);
			color: white;
			transition: background-color 0.2s;
			cursor: pointer;

			&:hover,
			&:focus {
				background-color: var(--color-theme-focus);
				border-color: var(--color-theme-focus);
			}

			&:focus-visible {
				outline: 2px solid var(--color-link);
				outline-offset: 2px;
			}
		}

		.plan-button {
			display: inline-block;
			background-color: transparent;
			color: var(--color-theme);
			border: 2px solid var(--color-theme);
			margin: 0;
			padding: 8px 12px;
			border-radius: 10px;
			font: inherit;
			font-size: 1rem;
			transition: background-color 0.2s;
			text-decoration: none;

			&:hover,
			&:focus {
				background-color: #0000000d;
			}
		}
	}
</style>
