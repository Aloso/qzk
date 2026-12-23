<script lang="ts">
	import EventViewSmall from '#lib/components/events/EventViewSmall.svelte'
	import { m } from '#lib/paraglide/messages.js'

	let { data } = $props()
</script>

<svelte:head>
	<title>{m.home_events()} | Queeres Zentrum Kassel</title>
</svelte:head>

<section class="events-page">
	<h1>{m.home_events()}</h1>
	<div class="event-container">
		{#each data.events as event (event.id)}
			<EventViewSmall {event} />
		{/each}
	</div>
</section>

<style lang="scss">
	.events-page {
		width: 100%;
		max-width: 56rem;
		margin: 0 auto;
	}

	h1 {
		margin: 2rem 0;
	}

	.event-container {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
</style>
