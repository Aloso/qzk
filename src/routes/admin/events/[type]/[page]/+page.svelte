<script lang="ts">
	import MonthNav from '#lib/components/calendar/MonthNav.svelte'
	import EventViewSmall from '#lib/components/events/EventViewSmall.svelte'
	import Pagination from '#lib/components/Pagination.svelte'
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import { goto, refreshAll } from '$app/navigation'
	import { onMount } from 'svelte'
	import type { PageData } from './$types'

	interface Props {
		data: PageData
	}

	let { data }: Props = $props()
	let monthStart = $derived(data.monthStart ? new Date(data.monthStart) : new Date())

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
	<title>Veranstaltungen | Admin | QuZ</title>
</svelte:head>

<h1>
	{data.type === 'archived'
		? 'Papierkorb'
		: data.type === 'draft'
			? 'Entwürfe'
			: data.type === 'published'
				? 'Veröffentlicht'
				: data.type === 'past'
					? 'Ehemalig'
					: data.type === 'months'
						? 'Nach Monat'
						: ''}
</h1>

<div>
	{#if data.type === 'months'}
		<MonthNav
			year={monthStart.getFullYear()}
			month={monthStart.getMonth()}
			onChange={(year, month) => {
				const monthNew = `${year}-${String(month + 1).padStart(2, '0')}-01`
				goto(localizeHref(`/admin/events/months/${monthNew}`), { replaceState: true })
			}}
		/>
		<br />
	{/if}

	<Pagination
		label="{data.count} {data.count === 1 ? 'Veranstaltung' : 'Veranstaltungen'}"
		page={data.page}
		maxPage={data.maxPage}
		createUrl={page => `/admin/events/${data.type}/${page}`}
	/>

	<div class="event-grid">
		{#each data.events as event (event.key)}
			<EventViewSmall {event} openInNewTab />
		{/each}
		<div></div>
		<div></div>
		<div></div>
	</div>

	<Pagination
		page={data.page}
		maxPage={data.maxPage}
		createUrl={page => `/admin/events/${data.type}/${page}`}
	/>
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
