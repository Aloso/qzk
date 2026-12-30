<script lang="ts">
	import type { FormTime } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale } from '#lib/paraglide/runtime.js'

	interface Props {
		time: FormTime
		onRemove?: () => void
		onApplyTimeAfterwards?: () => void
	}

	interface Values {
		startDate?: string
		startTime?: string
		endDate?: string
		endTime?: string
		longerPeriod: boolean
	}

	let { time = $bindable(), onRemove, onApplyTimeAfterwards }: Props = $props()

	let locale = getLocale()

	let prevTime = $state(time)
	let values = $state(initialValues(time))
	$effect(() => {
		if (
			time.start?.getTime() !== prevTime.start?.getTime() ||
			time.end?.getTime() !== prevTime.end?.getTime() ||
			time.variant !== prevTime.variant
		) {
			values = initialValues(time)
			prevTime = time
		}
	})

	function initialValues({ start, end, variant }: FormTime): Values {
		const dateFormat = {
			timeZone: 'Europe/Berlin',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
		} as const
		const startDate = start ? start.toLocaleDateString('en-CA', dateFormat) : ''
		const endDate = end ? end.toLocaleDateString('en-CA', dateFormat) : ''

		const timeFormat = { timeZone: 'Europe/Berlin', timeStyle: 'short' } as const
		const startTime = variant.startsWith('time')
			? start?.toLocaleTimeString(locale, timeFormat)
			: ''
		const endTime = variant === 'time-range' ? end!.toLocaleTimeString(locale, timeFormat) : ''

		return {
			startDate,
			startTime,
			endDate,
			endTime,
			longerPeriod: variant === 'day-range',
		}
	}

	$effect(() => {
		const { startDate, startTime, endDate, endTime, longerPeriod } = values
		time = {
			variant: longerPeriod ? 'day-range' : !startTime ? 'day' : !endTime ? 'time' : 'time-range',
			start: longerPeriod ? dateFrom(startDate) : dateFrom(startDate, startTime),
			end: longerPeriod ? dateFrom(endDate) : dateTimeFrom(startDate, endTime),
		}
	})

	$effect(() => {
		if (values.startDate && values.longerPeriod) {
			const start = new Date(
				values.startTime ? `${values.startDate}T${values.startTime}` : values.startDate,
			)
			if (values.endDate) {
				const end = new Date(values.endDate)
				if (end < start) {
					values.endDate = values.startDate
				}
			} else {
				values.endDate = values.startDate
			}
		}
	})

	function dateFrom(date?: string, time?: string): Date | undefined {
		const d = date || undefined
		const t = time || undefined
		if (d) {
			return new Date(t ? `${d}T${t}` : d)
		}
	}
	function dateTimeFrom(date?: string, time?: string): Date | undefined {
		const d = date || undefined
		const t = time || undefined
		if (d && t) {
			return new Date(`${d}T${t}`)
		}
	}
</script>

{#if values.longerPeriod}
	<div class="time-slot">
		<label>
			<em class="required">{m.pf_datetime_date_start()}</em>
			<input type="date" class="plain" bind:value={values.startDate} required />
		</label>
		<label>
			<em class="required">{m.pf_datetime_date_end()}</em>
			<input type="date" class="plain" bind:value={values.endDate} required={values.longerPeriod} />
		</label>
		<div class="filler"></div>
	</div>
{:else}
	<div class="time-slot vertical">
		<label class="horizontal">
			<em class="required">{m.pf_datetime_date()}</em>
			<input type="date" class="plain" bind:value={values.startDate} required />
		</label>
		<label class="horizontal">
			<em class="required">{m.pf_datetime_time()}</em>
			<div>
				<input type="time" class="plain" bind:value={values.startTime} />
				<em>{m.pf_datetime_until()}</em>
				<input type="time" class="plain" bind:value={values.endTime} />
				{#if onApplyTimeAfterwards}
					<div style="flex-basis: 100%;"></div>
					<button type="button" class="small" onclick={onApplyTimeAfterwards}>
						↓ {m.pf_datetime_apply_times_to_following_appointments()}
					</button>
				{/if}
			</div>
		</label>

		{#if onRemove}
			<button type="button" class="small remove" onclick={onRemove} title={m.actions_remove()}>
				<svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor">
					<path d="M2,2 L14,14 M 2,14 L 14,2" stroke-width="2" />
				</svg>
			</button>
		{/if}
	</div>
{/if}

<style lang="scss">
	.time-slot {
		position: relative;
		display: flex;
		gap: 0.8rem;
		border: 1px solid #aaa;
		border-radius: 15px;
		padding: 0.8rem;
		margin: 0 0 0.5rem 0;
		background-color: white;

		&.vertical {
			flex-direction: column;
			padding: 0.4rem 0.8rem;
			gap: 0;

			input {
				margin: 0;
			}

			label {
				flex-direction: row;
				align-items: center;

				em {
					display: inline-block;
					width: 3.5rem;

					&:not(:first-child) {
						width: auto;
						padding: 0 0.4rem;
					}
				}

				> em {
					align-self: start;
					margin-top: 0.35rem;
				}
			}
		}
	}

	label {
		display: flex;
		flex-direction: column;
		transition: color 0.2s;

		&:hover,
		&:focus-within {
			color: var(--color-theme);
		}

		em {
			display: block;
			font-style: normal;
			font-size: 0.85rem;
		}
	}

	input {
		background-color: transparent;
		border: none;
		font: inherit;
		font-size: 95%;
		margin: 0 0 -0.5rem 0;
		padding: 0.5rem 0;
		min-width: 50px;
		transition: border-color 0.2s;
		vertical-align: baseline;

		&:hover,
		&:focus {
			border-color: var(--color-theme);
			outline: none;
		}

		.vertical & {
			margin: 0 0 -0.25rem 0;
			padding: 0.25rem 0;
		}
	}

	input[type='time'] {
		max-width: 5rem;
		min-width: 0;
	}

	.filler {
		flex-grow: 1;
	}

	.controls {
		margin: 0.3rem 0;
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.remove {
		color: #b00;
		position: absolute;
		top: 0.4rem;
		right: 0.4rem;
		padding: 0.4rem;
		background-color: transparent;

		&:hover,
		&:focus-visible {
			color: #e00;
			background-color: #e002 !important;
		}
	}
</style>
