<script lang="ts">
	import type { FormTime } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'

	interface Props {
		time: FormTime
		isEditing: boolean
		onRemove?: () => void
		onEdit?: () => void
	}

	interface Values {
		startDate?: string
		startTime?: string
		endDate?: string
		endTime?: string
		weekdayFmt?: string
		dayFmt?: string
		endTimeFmt?: string
		longerPeriod: boolean
	}

	let { time = $bindable(), isEditing, onRemove, onEdit }: Props = $props()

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
		const [startDate = ''] = start?.toISOString().split('T') ?? []
		const [endDate = ''] = end?.toISOString().split('T') ?? []

		const timeFormat = { timeZone: 'Europe/Berlin', timeStyle: 'short' } as const
		const dateFormat = { timeZone: 'Europe/Berlin', dateStyle: 'medium' } as const
		const dateTimeFormat = {
			timeZone: 'Europe/Berlin',
			dateStyle: 'medium',
			timeStyle: 'short',
		} as const

		const startTime = variant.startsWith('time')
			? start?.toLocaleTimeString(undefined, timeFormat)
			: ''
		const endTime = variant === 'time-range' ? end!.toLocaleTimeString(undefined, timeFormat) : ''

		const weekdayFmt = start?.toLocaleString(undefined, { weekday: 'short' })
		const dayFmt = start?.toLocaleString(
			undefined,
			variant === 'time' || variant === 'time-range' ? dateTimeFormat : dateFormat,
		)
		const endTimeFmt =
			variant === 'time-range' ? end?.toLocaleTimeString(undefined, timeFormat) : undefined

		return {
			startDate,
			startTime,
			endDate,
			endTime,
			weekdayFmt,
			dayFmt,
			endTimeFmt,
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
{:else if !isEditing && values.startDate}
	<div class="time-slot small">
		{values.weekdayFmt}, {values.dayFmt}{values.endTimeFmt && ' – '}{values.endTimeFmt}

		<div class="filler"></div>

		{#if onEdit}
			<button type="button" class="edit" onclick={onEdit} aria-label={m.actions_edit()}>
				<svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
					<polygon points="263.75,145.68 43.5,365.92 43.5,466.5 152.04,466.5 368.31,250.23" />
					<path
						d="M458.07,139.61l-83.7-83.69c-5.76-5.76-15.1-5.76-20.86,0l-67.13,67.13l104.56,104.55l67.13-67.13 C463.83,154.71,463.83,145.37,458.07,139.61z"
					/>
				</svg>
			</button>
		{/if}
		{#if onRemove}
			<button type="button" class="remove" onclick={onRemove} aria-label={m.actions_delete()}>
				<svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor">
					<path d="M2,2 L14,14 M 2,14 L 14,2" stroke-width="2" />
				</svg>
			</button>
		{/if}
	</div>
{:else}
	<div class="time-slot vertical">
		<label class="horizontal">
			<em class="required">{m.pf_datetime_date()}</em>
			<input type="date" class="plain" bind:value={values.startDate} required />
		</label>
		<label class="horizontal">
			<em class="required">{m.pf_datetime_time()}</em>
			<input type="time" class="plain" bind:value={values.startTime} />
			<em>{m.pf_datetime_until()}</em>
			<input type="time" class="plain" bind:value={values.endTime} />
		</label>

		{#if onRemove}
			<button
				type="button"
				class="remove absolute"
				onclick={onRemove}
				aria-label={m.actions_delete()}
			>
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
		padding: 0.8rem;
		margin: 0 0 -1px 0;
		background-color: white;

		&:first-child {
			border-top-left-radius: 15px;
			border-top-right-radius: 15px;
		}
		&:last-child {
			border-bottom-left-radius: 15px;
			border-bottom-right-radius: 15px;
		}

		&.small {
			padding: 0.5rem 0.6rem;
		}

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
		margin: 0 0 -0.4rem 0;
		padding: 0.4rem 0;
		min-width: 50px;
		transition: border-color 0.2s;
		vertical-align: baseline;

		&:hover,
		&:focus {
			border-color: var(--color-theme);
			outline: none;
		}
	}

	input[type='time'] {
		max-width: 5rem;
		min-width: 0;
	}

	.filler {
		flex-grow: 1;
	}

	.edit {
		float: right;
		display: block;
		width: 32px;
		height: 32px;
		padding: 8px;
		background: transparent;
		border: none;
		border-radius: 10px;
		margin: -4px;
		cursor: pointer;

		svg {
			display: block;
		}

		&:hover {
			color: black;
			background-color: #0001;
		}
	}

	.remove {
		float: right;
		display: block;
		width: 32px;
		height: 32px;
		padding: 8px;
		color: #b00;
		background: transparent;
		border: none;
		border-radius: 10px;
		margin: -4px;
		cursor: pointer;

		svg {
			display: block;
		}

		&.absolute {
			position: absolute;
			top: 0.5rem;
			right: 0.6rem;
		}

		&:hover {
			color: #f00;
			background-color: #0001;
		}
	}
</style>
