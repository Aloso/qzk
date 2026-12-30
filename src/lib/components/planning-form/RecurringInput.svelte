<script lang="ts">
	import { m } from '#lib/paraglide/messages.js'
	import { getLocale } from '#lib/paraglide/runtime.js'
	import { addDays, type Repetition } from './timeHelpers'

	interface Props {
		start: Date
		eventRepetition?: 'W1' | 'W2' | 'W3' | 'W4' | 'M' | '-M'
	}

	let { start, eventRepetition = $bindable() }: Props = $props()

	let locale = getLocale()

	let weekday = $derived(start.toLocaleString(locale, { weekday: 'long' }))
	let monthIndex = $derived(Math.ceil(start.getDate() / 7))
	let values = $derived<Repetition[]>([
		'W1',
		'W2',
		'W3',
		'W4',
		...(monthIndex <= 4 ? (['M'] as const) : []),
		...(addDays(start, 7).getMonth() !== start.getMonth() ? (['-M'] as const) : []),
	])
</script>

{#each values as value (value)}
	<label>
		<input type="radio" name="event-repetition" {value} bind:group={eventRepetition} />
		<span>
			{value === 'M'
				? m.pf_datetime_rec_M({ n: monthIndex, weekday })
				: value === '-M'
					? m.pf_datetime_rec_M_last({ weekday })
					: m[`pf_datetime_rec_${value}`]()}
		</span>
	</label>
{/each}

<style lang="scss">
	label {
		display: flex;
		gap: 0.2rem;
		padding: 0.4rem 0.5rem;
		font-size: 1rem;

		@media (pointer: coarse) {
			padding-block: 0.55rem;
		}

		span {
			text-box-trim: trim-both;
			text-box-edge: cap alphabetic;
		}
	}
</style>
