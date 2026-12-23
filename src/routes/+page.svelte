<script lang="ts">
	import IgFeed from '#lib/components/IgFeed.svelte'
	import OpeningHours from '#lib/components/OpeningHours.svelte'
	import CalendarView from '#lib/components/calendar/CalendarView.svelte'
	import DayDetail from '#lib/components/calendar/DayDetail.svelte'
	import DonationForm from '#lib/components/donate/DonationForm.svelte'
	import EventViewSmall from '#lib/components/events/EventViewSmall.svelte'
	import { m } from '#lib/paraglide/messages.js'
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import BlogPostPreview from './blog/BlogPostPreview.svelte'

	const { data } = $props()

	const today = new Date()
	const filteredEvents = $derived(data.events?.filter(e => e.times.length > 0))
	const displayedEvents = $derived(filteredEvents?.slice(0, 5))

	let openCalendarDay = $state<Date>()
</script>

<svelte:head>
	<title>Queeres Zentrum Kassel</title>
	<meta name="description" content="Dies ist die Startseite des Queeren Zentrums Kassel" />
</svelte:head>

<div class="layout">
	<section class="important">
		<h2 class="sidebar-title">{m.home_opening_hours()}</h2>
		<OpeningHours {...data.generalInfo} />

		<h2 class="sidebar-title">{m.home_calendar()}</h2>
		<div class="calendar-wrapper">
			<CalendarView
				events={data.events}
				showDate={today}
				colorCoded
				highlightedDate={openCalendarDay}
				onClickDay={day => {
					if (day === openCalendarDay) {
						openCalendarDay = undefined
					} else {
						openCalendarDay = day
					}
				}}
			/>
		</div>

		{#if openCalendarDay}
			<DayDetail
				day={openCalendarDay}
				allEvents={data.events}
				onClose={() => (openCalendarDay = undefined)}
				onChangeDay={day => (openCalendarDay = day)}
			/>
		{/if}
	</section>

	<section class="events">
		<h2>{m.home_events()}</h2>

		<div class="event-container">
			{#each displayedEvents as event (event.id)}
				<EventViewSmall {event} />
			{/each}
		</div>
		{#if filteredEvents?.length > 0}
			<div class="events-actions">
				<a class="events-link" href={localizeHref('/veranstaltungen')}>
					{m.home_show_more_events()}
				</a>
			</div>
		{/if}

		<DonationForm />

		<!--
		{#if !data.feedback || data.feedback.date > Date.now() - 60_000}
			<FeedbackForm submitted={data.feedback !== undefined} />
		{/if}
		-->

		<h2>{m.home_new_blog_posts()}</h2>

		<div class="blog-posts">
			{#each data.posts as post (post.slug)}
				<BlogPostPreview {post} withImage />
			{/each}
		</div>
	</section>

	<section class="social-and-blog">
		<h2 class="sidebar-title">Instagram</h2>
		<IgFeed />

		<noscript><p>{m.noscript()}</p></noscript>
	</section>
</div>

<style lang="scss">
	@use './vars.scss';

	.layout {
		display: grid;
		grid-template:
			'events important' 0fr
			'events social-and-blog' 1fr
			/ 2fr 1fr;
		gap: 0 3rem;

		@media (max-width: 78rem) {
			grid-template: 'important' 'events' 'social-and-blog' / 1fr;
			max-width: 44rem;
		}
	}

	@media (max-width: vars.$DESKTOP_BP) {
		:global(h2) {
			font-size: calc(1.5rem + 0.4vw);
		}
		:global(.title-link) {
			font-size: calc(1.2rem + 0.2vw);
		}
	}

	.important {
		grid-area: important;
		max-width: calc(100vw - 2rem);
	}
	.events {
		grid-area: events;
		max-width: calc(100vw - 2rem);
	}
	.social-and-blog {
		grid-area: social-and-blog;
		max-width: calc(100vw - 2rem);
	}

	.events h2 {
		margin-bottom: 20px;
	}

	.event-container {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1.25rem 0;
	}

	.events-actions {
		text-align: center;

		.events-link {
			color: inherit;
			text-decoration: none;
			display: inline-block;
			padding: 0.5rem 0.7rem;
			background-color: #eee;
			border-radius: 10px;

			&:hover,
			&:focus {
				background-color: #ceebff;
			}
		}
	}

	.important {
		margin-top: 1.8rem;

		@media (max-width: 78rem) {
			margin-top: 0;
		}
	}

	@media (min-width: 78.01rem) {
		.sidebar-title {
			font-size: 1.33rem;
			font-weight: 600;
			margin-bottom: 1em;
		}
	}

	.blog-posts {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
	}
</style>
