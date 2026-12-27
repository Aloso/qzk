<script lang="ts">
	interface Props {
		value: number
		emotion?: number
		emoji: string
	}

	let { value, emotion = $bindable(), emoji }: Props = $props()
</script>

<button
	class="emoji"
	aria-checked={emotion === value}
	onclick={() => (emotion = value)}
	role="radio"
>
	{emoji}
</button>

<style lang="scss">
	.emoji {
		font-size: 1.6rem;
		border: 1px solid transparent;
		background-color: transparent;
		border-radius: 10px;
		padding: 5px;

		&:hover,
		&:focus {
			border-color: var(--orchid-border-active);
		}

		&[aria-checked='true'] {
			border-color: var(--orchid-border-active);
			background-color: var(--orchid-medium);
		}

		@media (min-width: 28.125rem) {
			font-size: 2rem;
		}
	}
</style>
