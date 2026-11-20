<script lang="ts">
	let { info }: { info: string[] } = $props()
</script>

<div class="important-info">
	{#each info as info (info)}
		<p>{info}</p>
	{/each}
</div>

<style lang="scss">
	.important-info {
		background-color: #ffedb9;
		border-bottom: 2px solid #0001;
		padding: 0.75rem 1rem;
		margin: 0 0 -1rem 0;

		p {
			font-size: 0.95rem;
			text-align: center;
			line-height: 1.25rem;
			margin: 0.75rem 0;
			text-wrap: balance;

			&:first-child {
				margin-top: 0;
			}

			&:last-child {
				margin-bottom: 0;
			}
		}
	}
</style>
