<script lang="ts">
	interface Props {
		tabs: string[]
		active: string
	}

	let { tabs, active = $bindable() }: Props = $props()
</script>

<div class="tabs">
	{#each tabs as tab (tab)}
		<button class="plain" class:active={active === tab} onclick={() => (active = tab)}>
			{tab}
		</button>
	{/each}
</div>

<style lang="scss">
	.tabs {
		display: flex;
		align-content: flex-start;
		justify-content: stretch;
		margin-bottom: 1rem;
		margin-right: 2px;

		button {
			flex-grow: 1;
			margin: 0 -1px 0 0;
			background-color: white;
			border: 1px solid var(--orchid-border);
			padding: 0.5rem 0.8rem;
			white-space: nowrap;
			color: #333;
			font: inherit;
			font-size: 1.1rem;
			text-decoration: none;
			cursor: pointer;
			transition:
				background-color 0.2s,
				border-color 0.2s;

			&:hover,
			&:focus {
				background-color: var(--orchid-light-active);
			}

			&:first-child {
				border-radius: 10px 0 0 10px;
			}

			&:last-child {
				border-top-right-radius: 10px;
				border-bottom-right-radius: 10px;
			}

			&.active {
				color: black;
				background-color: var(--orchid-prominent);
				border-color: var(--orchid-border-active);
				font-weight: 600;
				z-index: 2;
			}
		}
	}
</style>
