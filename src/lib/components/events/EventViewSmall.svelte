<script lang="ts">
	import communityIcon from '#assets/decorations/community.svg?raw'
	import confettiIcon from '#assets/decorations/confetti.svg?raw'
	import craftingIcon from '#assets/decorations/crafting.svg?raw'
	import musicIcon from '#assets/decorations/music.svg?raw'
	import sportsIcon from '#assets/decorations/sports.svg?raw'
	import type { LimitedQuzEvent } from '#backend/event.ts'
	import type { Time } from '#lib/events/types.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale, localizeHref } from '#lib/paraglide/runtime.js'
	import { sanitizeHtmlPlain } from '#lib/utils/sanitize.ts'
	import { daysUntil } from '../timeCalc'

	interface Props {
		event: LimitedQuzEvent
		openInNewTab?: boolean
	}

	let { event, openInNewTab }: Props = $props()
	let locale = getLocale()

	let hyphenateTitle = $derived(locale === 'de' && /\p{Alpha}{16,}/u.test(event.titleDe))
	let title = $derived(locale === 'de' ? event.titleDe : (event.titleEn ?? event.titleDe))
	let summary = $derived(locale === 'de' ? event.summaryDe : (event.summaryEn ?? event.summaryDe))
	let description = $derived(locale === 'en' ? (event.descEn ?? event.descDe) : event.descDe)
	let previewText = $derived(summary || sanitizeHtmlPlain(description))
	let [dateLabel, weekdayLabel] = $derived(formatDate(event.times[0].start))
	let startTime = $derived(formatStartTime(event.times[0]))
	let place = $derived(formatEventPlace(event.place))
	let decorationIcon = $derived(
		event.decoration
			? {
					confetti: confettiIcon,
					sew: craftingIcon,
					music: musicIcon,
					community: communityIcon,
					sport: sportsIcon,
				}[event.decoration.blendImage]
			: undefined,
	)

	function formatDate(start: Date): readonly [string, string | void] {
		const days = daysUntil(start)
		if (days === 0) return [m.event_today(), undefined]
		if (days === 1) return [m.event_tomorrow(), undefined]
		const date = start
			.toLocaleDateString(locale, {
				timeZone: 'Europe/Berlin',
				day: 'numeric',
				month: 'short',
			})
			.replace(/\.$/, '')
		const weekday = start.toLocaleDateString(locale, {
			timeZone: 'Europe/Berlin',
			weekday: 'long',
		})
		return [date, weekday] as const
	}

	function formatStartTime(time: Time) {
		if (time.variant === 'day' || time.variant === 'day-range') return undefined
		return time.start.toLocaleTimeString(locale, {
			timeZone: 'Europe/Berlin',
			hour: locale === 'de' ? '2-digit' : 'numeric',
			minute: '2-digit',
		})
	}

	function formatEventPlace(place: LimitedQuzEvent['place']) {
		if (place.type === 'ONLINE') return m.pf_place_online()
		if (place.name === 'QZ_1') return `QuZ, ${m.pf_place_qz_1()}`
		if (place.name === 'QZ_2') return `QuZ, ${m.pf_place_qz_2()}`
		return place.address?.split(/\r?\n/, 1)[0].trim() || place.name
	}
</script>

<article class="event">
	<div
		class="event-date"
		style={event.decoration
			? `--gradient1: oklch(0.92 0.12 ${event.decoration.colors[0]});
			   --gradient2: oklch(0.92 0.12 ${event.decoration.colors[1]})`
			: undefined}
	>
		{#if decorationIcon}
			<div class="decoration-icon">{@html decorationIcon}</div>
		{/if}

		<div class={['date-label', { smaller: dateLabel.length > 7 }]}>{dateLabel}</div>
		{#if weekdayLabel}
			<div class={['weekday', { smaller: weekdayLabel.length > 8 }]}>{weekdayLabel}</div>
		{/if}
		{#if startTime}
			<div class="start-time">{startTime}</div>
		{/if}
	</div>

	<div class="event-content">
		<a
			class="event-title"
			href={localizeHref(`/veranstaltungen/${event.id}`)}
			target={openInNewTab ? '_blank' : undefined}
			class:hyphenateTitle
		>
			<h3>{title}</h3>
		</a>
		<a
			class="event-summary"
			href={localizeHref(`/veranstaltungen/${event.id}`)}
			target={openInNewTab ? '_blank' : undefined}
		>
			{previewText}
		</a>
		<div class="event-place" aria-label={m.event_anchor_place()}>
			<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
				<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
				<circle cx="12" cy="10" r="2.5" />
			</svg>
			<span>{place}</span>
		</div>
	</div>
</article>

<style lang="scss">
	.event {
		display: flex;
		align-items: stretch;
		gap: 1rem;
		box-sizing: border-box;
		border-bottom: 1px solid #ddd;
		padding: 0 0 1rem 0;
		align-items: start;
		color: inherit;
		font: inherit;
	}

	.event-date {
		display: flex;
		flex-direction: column;
		align-items: center;
		position: relative;
		justify-content: flex-start;
		box-sizing: border-box;
		align-self: stretch;
		width: 5.5rem;
		min-height: 6rem;
		max-height: 7rem;
		flex-shrink: 0;
		padding: 0.25rem;
		border-radius: 1rem;
		text-align: center;
		overflow: hidden;
		background-image: linear-gradient(
			to bottom,
			var(--gradient1, #ffd5ca),
			var(--gradient2, #c1e9c2)
		);

		.decoration-icon {
			position: absolute;
			width: 56px;
			height: 56px;
			right: 0.35rem;
			bottom: -0.5rem;
			opacity: 0.4;
			color: white;
		}

		.date-label {
			position: relative;
			display: block;
			width: 100%;
			background-color: #fffa;
			border-radius: 14px 14px 3px 3px;
			font-size: 1.1rem;
			font-weight: 600;
			line-height: 1.5;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			max-width: 100%;

			&.smaller {
				font-size: 0.9rem;
				line-height: 1.75;
			}
		}

		.weekday {
			position: relative;
			display: block;
			overflow: hidden;
			text-align: center;
			text-overflow: ellipsis;
			font-size: 0.8rem;
			font-weight: 450;
			margin: 0.2rem 0;
			text-transform: uppercase;

			&.smaller {
				font-size: 0.7rem;
			}
		}

		.start-time {
			position: relative;
			margin-top: 0.15rem;
			font-size: 1rem;
			line-height: 1.3;
		}
	}

	.event-content {
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.25rem;
	}

	.event-title {
		text-box: trim-start;
	}

	.event-title,
	.event-summary {
		color: inherit;
		text-decoration: none;

		&:hover,
		&:focus-visible {
			text-decoration: underline;
			text-decoration-color: var(--color-link);
			text-underline-offset: 0.15em;
		}
	}

	.event-title {
		font-family: inherit;
		font-weight: 600;
		font-size: 1.15rem;
		line-height: 1.35;

		h3 {
			font: inherit;
			margin: 0;
		}

		&.hyphenateTitle {
			hyphens: auto;
		}
	}

	.event-summary {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		line-clamp: 5;
		-webkit-line-clamp: 5;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: 1rem;
		line-height: 1.45;

		@media (min-width: 37.5rem) {
			line-clamp: 4;
			-webkit-line-clamp: 4;
		}
		@media (min-width: 46.875rem) {
			line-clamp: 3;
			-webkit-line-clamp: 3;
		}
	}

	.event-place {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		margin-top: 0.35rem;
		font-size: 0.9rem;
		font-weight: 600;
		line-height: 1.25;

		svg {
			width: 1rem;
			height: 1rem;
			flex: 0 0 auto;
			fill: none;
			stroke: currentColor;
			stroke-width: 2;
			stroke-linecap: round;
			stroke-linejoin: round;
		}
	}
</style>
