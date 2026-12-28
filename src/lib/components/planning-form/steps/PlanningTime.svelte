<script lang="ts">
	import type { FormTime, FormValuesTime } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'
	import TimeSlot from '../TimeSlot.svelte'

	interface Props {
		values: FormValuesTime
		valid: boolean
	}

	let { values = $bindable(), valid = $bindable() }: Props = $props()

	let isAddingTimes = $state(false)
	let isEditingTime = $state(values.times.length === 1 ? 0 : undefined)

	$effect(() => {
		valid = values.times.every(time => !!time.start)
	})

	function addCustomSlot() {
		if (values.times.length === 1) {
			isEditingTime = undefined
		}
		values.times.push({ variant: 'day' })
	}

	function addSlotAfterDays(days: number) {
		if (values.times.length === 1) {
			isEditingTime = undefined
		}

		const times = values.times.filter((t): t is FormTime & { start: Date } => t.start !== undefined)
		if (times.length === 0) return

		const last = times[times.length - 1]
		const variant = last.variant === 'day-range' ? 'day' : last.variant
		const start = last.variant === 'day-range' ? (last.end ?? last.start) : last.start
		const end = variant === 'day' ? last.start : last.end

		const startNew = new Date(start)
		startNew.setDate(startNew.getDate() + days)

		const endNew = end ? new Date(end) : undefined
		endNew?.setDate(endNew.getDate() + days)

		values.times.push({ variant, start: startNew, end: endNew })
	}

	function removeSlot(index: number) {
		values.times.splice(index, 1)
		if (values.times.length === 1) {
			isEditingTime = 0
		} else if (isEditingTime !== undefined && index <= isEditingTime) {
			isEditingTime = undefined
		}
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

<div>
	{#each values.times as _, i (i)}
		<TimeSlot
			bind:time={values.times[i]}
			isEditing={i === isEditingTime}
			onRemove={values.times.length < 2 ? undefined : () => removeSlot(i)}
			onEdit={() => (isEditingTime = i)}
		/>
	{/each}
</div>
<p class="optional">{m.pf_datetime_optionals()}</p>

{#if values.times[0]?.variant !== 'day-range'}
	{#if isAddingTimes}
		<div class="add-slot-area">
			{m.pf_datetime_next()}
			<div class="add-slot-options">
				<button type="button" class="small" onclick={() => addSlotAfterDays(7)}>
					{m.pf_datetime_after_weeks({ count: 1 })}
				</button>
				<button type="button" class="small" onclick={() => addSlotAfterDays(14)}>
					{m.pf_datetime_after_weeks({ count: 2 })}
				</button>
				<button type="button" class="small" onclick={() => addSlotAfterDays(21)}>
					{m.pf_datetime_after_weeks({ count: 3 })}
				</button>
				<button type="button" class="small" onclick={addCustomSlot}>
					{m.pf_datetime_other_date()}
				</button>
			</div>
		</div>
	{:else}
		<button type="button" class="add-slot" onclick={() => (isAddingTimes = true)}>
			{m.pf_datetime_add()}
		</button>
	{/if}
{/if}

<style lang="scss">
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

	.add-slot {
		display: block;
		width: 100%;
	}

	.add-slot-area {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		background: #f5f5f5;
		border: 1px solid #bbb;
		border-radius: 15px;
		padding: 0.75rem 1rem 1rem 1rem;
	}

	.add-slot-options {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.checkbox-label {
		display: flex;
		margin: 1rem 0;
		gap: 0.25rem;

		div {
			text-box: trim-both cap;
		}
	}
</style>
