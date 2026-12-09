<script lang="ts">
	import EventViewSmall from '#lib/components/events/EventViewSmall.svelte'
	import { refreshAll } from '$app/navigation'
	import { onMount } from 'svelte'

	let { data } = $props()

	onMount(() => {
		const listener = () => {
			refreshAll()
		}

		window.addEventListener('focus', listener)
		return () => {
			window.removeEventListener('focus', listener)
		}
	})
</script>

<svelte:head>
	<title>Meine Veranstaltungen | Admin | QuZ</title>
</svelte:head>

<h1>Meine Veranstaltungen</h1>

<div class="event-grid">
	{#each data.myEvents as event (event.id)}
		<EventViewSmall {event} openInNewTab />
	{/each}
	<div></div>
	<div></div>
	<div></div>
</div>

<style lang="scss">
	h1 {
		margin: 0;
		font-size: 2rem;
	}

	.event-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
		gap: 0 2rem;
		align-items: start;
	}
</style>
