<script lang="ts">
	import type { FormTime, FormValuesTime } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale } from '#lib/paraglide/runtime.js'
	import RecurringInput from '../RecurringInput.svelte'
	import {
		addDays,
		baseDate,
		seriesDates,
		shiftTime,
		withTimeOf,
		type StartedTime,
	} from '../timeHelpers'
	import TimeSlot from '../TimeSlot.svelte'

	interface Props {
		values: FormValuesTime
		valid: boolean
	}

	let { values = $bindable(), valid = $bindable() }: Props = $props()

	let locale = getLocale()

	let lastTime = $derived(values.times[values.times.length - 1])
	let seriesModalOpen = $state(false)
	let eventRepetition = $state<'W1' | 'W2' | 'W3' | 'W4' | 'M' | '-M'>()
	let eventEnd = $state<Date>()
	let seriesLength = $derived(
		lastTime.start && eventRepetition && eventEnd
			? seriesDates(lastTime.start, eventRepetition, eventEnd).length
			: undefined,
	)
	let eventSeriesValid = $derived(
		!!lastTime.start &&
			!!eventRepetition &&
			!!eventEnd &&
			eventEnd.getTime() > lastTime.start.getTime(),
	)

	function closeRecurringModal() {
		seriesModalOpen = false
		eventRepetition = undefined
		eventEnd = undefined
	}

	function applyRecurringAppointments() {
		const { start } = lastTime
		if (!start || !eventRepetition || !eventEnd) return

		const last: StartedTime = { ...lastTime, start }
		const base = baseDate(last)
		const dayNumber = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000

		values.times.push(
			...seriesDates(base, eventRepetition, eventEnd).map(date =>
				shiftTime(last, dayNumber(date) - dayNumber(base)),
			),
		)
		closeRecurringModal()
	}

	function applyTimesToFollowing(index: number) {
		const source = values.times[index]
		if (!source?.start || source.variant === 'day-range') return

		const { variant, start, end } = source
		// 1 instead of 0 if it wraps over midnight
		const endsNextDay = end && end.toDateString() !== start.toDateString() ? 1 : 0

		for (let j = index + 1; j < values.times.length; j++) {
			const target = values.times[j]
			if (!target.start) continue

			const newStart = withTimeOf(target.start, start)
			values.times[j] = {
				variant,
				start: newStart,
				end:
					variant === 'time-range' && end
						? withTimeOf(addDays(newStart, endsNextDay), end)
						: undefined,
			}
		}
	}

	$effect(() => {
		valid = values.times.every(time => !!time.start)
	})

	function addSlotAfterDays(days: number) {
		const last = values.times.findLast((t): t is StartedTime => t.start !== undefined)
		if (last) values.times.push(shiftTime(last, days))
	}

	function removeSlot(index: number) {
		values.times.splice(index, 1)
	}

	function timeSummary({ start, end, variant }: FormTime) {
		const timeFormat = { timeZone: 'Europe/Berlin', timeStyle: 'short' } as const
		const dateFormat = { timeZone: 'Europe/Berlin', dateStyle: 'medium' } as const
		const dateTimeFormat = {
			timeZone: 'Europe/Berlin',
			dateStyle: 'medium',
			timeStyle: 'short',
		} as const

		const weekdayFmt = start?.toLocaleString(locale, { weekday: 'short' })
		const dayFmt = start?.toLocaleString(
			locale,
			variant === 'time' || variant === 'time-range' ? dateTimeFormat : dateFormat,
		)
		const endTimeFmt =
			variant === 'time-range' ? end?.toLocaleTimeString(locale, timeFormat) : undefined

		return endTimeFmt ? `${weekdayFmt}, ${dayFmt} – ${endTimeFmt}` : `${weekdayFmt}, ${dayFmt}`
	}

	function hasDifferentTimeAfter(index: number) {
		function hasSameTime(d1: Date, d2?: Date) {
			return d1.getHours() === d2?.getHours() && d1.getMinutes() === d2.getMinutes()
		}

		const time = values.times[index]
		const { start, end } = time
		return (
			(start && values.times.slice(index + 1).some(t => !hasSameTime(start, t.start))) ||
			(end && values.times.slice(index + 1).some(t => !hasSameTime(end, t.end)))
		)
	}
</script>

<div class="section-title">{m.pf_datetime()}</div>

{#if values.times.length === 1}
	<label class="checkbox-label">
		<input
			type="checkbox"
			checked={values.times[0].variant === 'day-range'}
			onchange={e => {
				if (e.currentTarget.checked) {
					values.times[0] = {
						variant: 'day-range',
						start: values.times[0].start,
						end: values.times[0].start,
					}
				} else {
					values.times[0] = {
						variant: 'day',
						start: values.times[0].start,
					}
				}
			}}
		/>
		<div>{m.pf_long_event()}</div>
	</label>
{/if}

{#if values.times.length === 1}
	<TimeSlot bind:time={values.times[0]} />
{:else}
	{#each values.times as time, i (i)}
		<details name="time-slots">
			<summary>{timeSummary(time)}</summary>

			<TimeSlot
				bind:time={values.times[i]}
				onRemove={() => removeSlot(i)}
				onApplyTimeAfterwards={hasDifferentTimeAfter(i)
					? () => applyTimesToFollowing(i)
					: undefined}
			/>
		</details>
	{/each}
{/if}
<p class="optional">{m.pf_datetime_optionals()}</p>

{#if values.times[0]?.variant !== 'day-range'}
	<div class="add-appointments-area">
		<button type="button" class="add-slot" onclick={() => addSlotAfterDays(7)}>
			{m.pf_datetime_add()}
		</button>
		<button
			type="button"
			class="add-slot"
			disabled={!lastTime.start}
			onclick={() => (seriesModalOpen = true)}
		>
			{m.pf_datetime_recurring()}
		</button>
	</div>
{/if}

{#if seriesModalOpen}
	<dialog class="popup" {@attach el => el.showModal()} closedby="any" onclose={closeRecurringModal}>
		<h2>{m.pf_datetime_recurring()}</h2>
		<p>{m.pf_datetime_rec_start({ start: timeSummary(lastTime) })}</p>
		<p>
			{m.pf_datetime_rec_end()}
			<input
				type="date"
				value={eventEnd?.toISOString().split('T')[0]}
				oninput={e => (eventEnd = e.currentTarget.valueAsDate ?? undefined)}
			/>
		</p>

		<p>{m.pf_datetime_rec_repetition()}</p>
		<RecurringInput start={lastTime.start!} bind:eventRepetition />

		<div class="popup-actions">
			<button type="button" class="secondary" onclick={closeRecurringModal}>
				{m.actions_cancel()}
			</button>
			<button
				type="button"
				class="primary"
				disabled={!eventSeriesValid}
				onclick={applyRecurringAppointments}
			>
				{m.pf_datetime_rec_confirm({ n: seriesLength ?? '' })}
			</button>
		</div>
	</dialog>
{/if}

<style lang="scss">
	@use '../../../../routes/mixins';

	.section-title {
		font-weight: 600;
		font-size: 1.5rem;
		margin: 1.5rem 0 1rem 0;
	}

	p {
		margin: 1rem 0;
		font-size: 93%;

		&.optional {
			color: green;
		}
	}

	details {
		padding-left: 1rem;

		@supports (interpolate-size: allow-keywords) {
			interpolate-size: allow-keywords;

			&::details-content {
				transition:
					height 0.2s ease,
					content-visibility 0.2s ease allow-discrete;
				height: 0;
				overflow: hidden;
			}

			&[open]::details-content {
				height: auto;
			}
		}

		summary {
			font-size: 0.95em;
			padding: 0.25rem 0.5rem;
			border-radius: 10px;
			margin: 0 0 0.2rem -1rem;
			cursor: pointer;

			@media (pointer: coarse) {
				line-height: 1.66;
			}

			&:hover,
			&:focus-visible {
				background-color: #0001;
				outline: none;
			}
		}
	}

	.add-appointments-area {
		display: flex;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.add-slot {
		display: block;
		flex-grow: 1;
	}

	.checkbox-label {
		display: flex;
		margin: 1rem 0;
		gap: 0.25rem;

		div {
			text-box-trim: trim-both;
			text-box-edge: cap alphabetic;
		}
	}

	.popup {
		border-radius: 30px;
		padding: min(2rem, 1.5rem + 1vw);
		width: min(95vw, 33rem + 2vw);
		@include mixins.dialog;

		h2 {
			margin-top: 0;
			font-size: 1.75rem;
			line-height: 1.3em;
			margin-bottom: 1em;
		}

		p {
			font-size: 1rem;
			margin-bottom: 0.25rem;
		}

		.popup-actions {
			display: flex;
			justify-content: space-between;
			margin-top: 1.5rem;
			gap: 1rem;

			button {
				display: block;
				white-space: nowrap;
				overflow: hidden;
				text-overflow: ellipsis;
			}

			button:disabled {
				opacity: 0.5;
			}
		}
	}
</style>
