<script lang="ts">
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import { page } from '$app/state'
	import { onMount, type Snippet } from 'svelte'
	import type { Data } from './+layout.server'

	interface Props {
		children: Snippet
		data: Data
	}

	let { children, data }: Props = $props()

	let currentMonthStart = new Date()
	currentMonthStart.setDate(1)
	currentMonthStart.setHours(12, 0, 0, 0)
	let monthDate = currentMonthStart.toISOString().split('T')[0]

	onMount(() => {
		if (data.user) {
			localStorage.loggedIn = 'true'
		}
	})
</script>

<div class="layout">
	{#if data.user}
		<nav>
			<div class="user-info">
				Angemeldet als <b>{data.user.name}</b>
			</div>

			<a
				class={{ button: true, active: page.route.id === '/admin/welcome' }}
				href={localizeHref('/admin/welcome')}
			>
				Mein Profil
			</a>
			{#if data.user.roles.includes('userManager')}
				<a
					class={{ button: true, active: page.route.id === '/admin/manage-users' }}
					href={localizeHref('/admin/manage-users')}
				>
					User verwalten
				</a>
			{/if}
			{#if data.user.roles.includes('groupLead')}
				<a
					class={{ button: true, active: page.route.id === '/admin/my-events' }}
					href={localizeHref('/admin/my-events')}
				>
					Meine Veranstaltungen
				</a>
			{/if}
			{#if data.user.roles.includes('coordinator')}
				<a class="button" href={localizeHref('/admin/events/draft/1')}>Event-Verwaltung</a>
				<div class="submenu">
					<a
						class={{ button: true, active: page.url.pathname.startsWith('/admin/events/draft/') }}
						href={localizeHref('/admin/events/draft/1')}
					>
						Entwürfe
					</a>
					<a
						class={{
							button: true,
							active: page.url.pathname.startsWith('/admin/events/published/'),
						}}
						href={localizeHref('/admin/events/published/1')}
					>
						Veröffentlicht
					</a>
					<a
						class={{ button: true, active: page.url.pathname.startsWith('/admin/events/past/') }}
						href={localizeHref('/admin/events/past/1')}
					>
						Ehemalig
					</a>
					<a
						class={{ button: true, active: page.url.pathname.startsWith('/admin/events/months/') }}
						href={localizeHref(`/admin/events/months/${monthDate}`)}
					>
						Nach Monat
					</a>
					<a
						class={{
							button: true,
							active: page.url.pathname.startsWith('/admin/events/archived/'),
						}}
						href={localizeHref('/admin/events/archived/1')}
					>
						Papierkorb
					</a>
				</div>
				<a
					class={{ button: true, active: page.route.id === '/admin/feedback' }}
					href={localizeHref('/admin/feedback')}
				>
					Feedback
				</a>
			{/if}
			<hr />
			<a class="button" href={localizeHref('/admin/logout')} data-sveltekit-reload>Abmelden</a>
		</nav>
	{/if}

	<main class:login={!data.user}>
		{@render children()}
	</main>
</div>

<style lang="scss">
	@use '../vars';

	.layout {
		box-sizing: border-box;
		display: flex;
		gap: 2rem;
		flex-direction: column;
		width: 100%;
		max-width: 82rem;
		margin: 0 auto;
		padding: 2rem;

		@media (min-width: calc(vars.$BREAKPOINT_XL + 0.01rem)) {
			flex-direction: row;
			align-items: start;
		}
	}

	nav {
		flex-shrink: 0;

		@media (min-width: calc(vars.$BREAKPOINT_XL + 0.01rem)) {
			width: 14rem;
			border-bottom: 0;
			border-right: 2px solid #ddd;
			position: sticky;
			top: 5rem;
			overflow: auto;
			padding-bottom: 0;
			padding-right: 2rem;
		}

		.user-info {
			margin: 0 0 0.5rem 0.5rem;
		}

		hr {
			margin: 0.5rem 0.5rem;
		}

		a.button {
			display: block;
			padding: 0.33rem 0.5rem;
			transition: 0.2s;
			border-radius: 0.33rem;
			background-color: transparent;
			color: inherit;
			text-align: left;

			&.active {
				background-color: #ceebff;
				font-weight: 600;
			}
		}

		.submenu {
			margin: 0 0 0 1rem;
		}
	}

	main {
		flex-grow: 1;

		&.login {
			max-width: 500px;
			margin: 0 auto;
		}
	}
</style>
