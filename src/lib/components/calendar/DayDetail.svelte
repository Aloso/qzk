<script lang="ts">
	import type { LimitedQuzEvent, QuzEvent } from '#backend/event.ts'
	import { getInBetween } from '#lib/events/intersections.js'
	import type { Time } from '#lib/events/types.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale, localizeHref } from '#lib/paraglide/runtime.js'
	import { browser } from '$app/env'

	interface Props {
		day: Date
		allEvents: (LimitedQuzEvent & { allTimes?: QuzEvent['times'] })[]
		onClose: () => void
	}

	let { day, allEvents, onClose }: Props = $props()
	let locale = getLocale()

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

	function formatPlace(place: QuzEvent['place']) {
		switch (place.type) {
			case 'PHYSICAL':
				if (place.name === 'Queeres Zentrum Kassel') return place.room
				else return place.name
			case 'ONLINE':
				return 'Online'
		}
	}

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

<div class="day-detail">
	<div class="top">
		<button type="button" class="back-button" onclick={onClose} aria-label={m.actions_back()}
		></button>
		{day.toLocaleDateString(locale, {
			day: 'numeric',
			month: 'long',
			weekday: 'long',
		})}
	</div>
	<ul class="event-list">
		{#each dayEvents as event (event.id)}
			<li style="--badge-bg: oklch(0.65 0.15 {event.decoration?.colors[1] ?? '#db71dd'})">
				<a href={localizeHref(`/veranstaltungen/${event.id}`)} class="title"
					>{locale === 'de' ? event.titleDe : (event.titleEn ?? event.titleDe)}</a
				>

				<br />
				{[formatPlace(event.place), formatTimes(event.time[0])]
					.filter(s => s !== undefined)
					.join(' · ')}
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
	</div>
</div>

<style lang="scss">
	.day-detail {
		box-sizing: border-box;
		border: 2px solid #d6d6d6;
		border-radius: 25px;
		overflow: hidden;
		height: 25rem;
		display: flex;
		flex-direction: column;
		margin: 0 0 2rem 0;
		animation: 0.5s fade-in;
	}

	.top {
		display: flex;
		gap: 0.5rem;
		height: 2.4rem;
		font-size: 1.1rem;
		line-height: 2.4rem;

		.back-button {
			border: none;
			width: 2.4rem;
			height: 2.4rem;
			padding: 0;
			margin: 0;
			background-color: transparent;
			border-radius: 100%;
			font: inherit;
			color: #555;

			&:hover,
			&:focus {
				background-color: #eee;
			}

			&::after {
				content: '';
				width: 0.5rem;
				height: 0.5rem;
				display: inline-block;
				border: 2px solid #9700a8;
				border-width: 0 0 0.15rem 0.15rem;
				transform: rotate(45deg);
				margin-right: -0.3rem;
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
				bottom: 7px;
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
	}

	.empty {
		color: #777;
	}

	.bottom {
		padding: 1rem;

		.plan-button {
			display: inline-block;
			background-color: var(--color-theme);
			color: white;
			border: none;
			margin: 0;
			padding: 10px 15px;
			border-radius: 10px;
			font: inherit;
			font-size: 1rem;
			transition: background-color 0.2s;
			text-decoration: none;

			&:hover,
			&:focus {
				background-color: var(--color-link);
			}
		}
	}
</style>
