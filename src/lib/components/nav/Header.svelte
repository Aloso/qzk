<script lang="ts">
	import type { Navigations } from '#lib/data/index.js'
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import { afterNavigate } from '$app/navigation'
	import { fade } from 'svelte/transition'
	import burgerClose from '../../../assets/burger-close.svg'
	import burger from '../../../assets/burger.svg'
	import logoBig from '../../../assets/logo-colorful.png'
	import DesktopNav from './DesktopNav.svelte'
	import MobileNav from './MobileNav.svelte'

	interface Props {
		url: string
		links: Navigations['header']
	}

	let { url, links }: Props = $props()
	let y = $state(0)
	let mobileOpen = $state(false)
	let searchOpen = $state(false)

	afterNavigate(() => {
		mobileOpen = false
	})

	let showSmall = $derived(y > 20 && !mobileOpen)

	function onSearchOpen() {
		searchOpen = true
	}

	function onSearchClose() {
		searchOpen = false
	}
</script>

<svelte:window bind:scrollY={y} />

<header class="desktop">
	<div class="header-i">
		<a class="logo-link" href={localizeHref('/')}>
			<img class="logo" src={logoBig} alt="Queeres Zentrum Kassel" />
		</a>

		<div class="header-ii">
			<DesktopNav {links} {url} onSearch={onSearchOpen} />
		</div>
	</div>
</header>

<header class="mobile" class:mobileOpen>
	{#if showSmall}
		<a class="logo-text-link" href={localizeHref('/')} transition:fade>Queeres Zentrum Kassel</a>
	{:else}
		<a class="logo-link" href={localizeHref('/')}>
			<img class="logo" src={logoBig} alt="Queeres Zentrum Kassel" transition:fade />
		</a>
	{/if}

	<button class="mobile-nav-button search plain" onclick={onSearchOpen}>
		<img src="/search.svg" alt="Suche" />
	</button>
	<button class="mobile-nav-button menu plain" onclick={() => (mobileOpen = !mobileOpen)}>
		{#key mobileOpen}
			<img src={mobileOpen ? burgerClose : burger} alt="Menü" transition:fade />
		{/key}
	</button>

	<MobileNav {links} {url} smaller={y > 20 && !mobileOpen} open={mobileOpen} />
</header>

{#if searchOpen}
	{#await import('../Search.svelte') then Search}
		<Search.default onselect={onSearchClose} onclose={onSearchClose} />
	{/await}
{/if}

<style lang="scss">
	@use 'sass:color';
	@use '../../../routes/vars';

	.desktop {
		font-size: 1.1rem;
		line-height: 2rem;
		letter-spacing: 0.03rem;
		z-index: 2;
		position: sticky;
		top: -182px;
		transition: margin-bottom 0.5s;

		.header-i {
			position: relative;
			padding-top: 2rem;
			z-index: 2; // higher than <main>
			background-color: vars.$COLOR_T0;
			border-bottom: 2px solid vars.$COLOR_T2;
			text-align: center;
		}

		.header-ii {
			display: flex;
			align-items: stretch;
			max-width: 70rem;
			padding: 10px 1rem 0;
			box-sizing: border-box;
			margin: 0 auto;
		}

		.logo-link {
			display: block;
			width: fit-content;
			margin: 0 auto;
			position: relative;
		}

		.logo {
			display: block;
			width: 50vw;
			max-width: 270px;
			aspect-ratio: 868 / 440;
			transition: width 0.5s;
		}

		@media (max-width: vars.$DESKTOP_BP) {
			display: none;
		}
	}

	.mobile {
		box-sizing: border-box;
		font-size: 1.1rem;
		line-height: 2rem;
		letter-spacing: 0.03rem;
		z-index: 2;
		position: sticky;
		height: calc(7rem + 2px);
		top: -3rem;
		gap: 1rem;
		transition: margin-bottom 0.5s;
		background-color: vars.$COLOR_T0;
		border-bottom: 2px solid vars.$COLOR_T2;
		display: none;
		transition: top 0.2s;

		&.mobileOpen {
			top: 0;
		}

		.logo-link {
			position: relative;
			display: block;
			width: min-content;
			height: 6rem;
			margin: 0.5rem 0 0.5rem 1rem;
		}

		.logo {
			position: absolute;
			height: 100%;
			width: auto;
		}

		.logo-text-link {
			display: block;
			position: absolute;
			bottom: 0;
			left: 1rem;
			right: 8rem;
			height: 4rem;
			line-height: 4rem;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			text-decoration: none;
			color: vars.$COLOR_T5;
			font-weight: 450;
			letter-spacing: 0;
		}

		@media (max-width: vars.$DESKTOP_BP) {
			display: block;
		}
	}

	.mobile-nav-button {
		position: fixed;
		top: 0.5rem;
		right: 1rem;
		display: block;
		background-color: transparent;
		width: 3rem;
		height: 3rem;
		margin: 0;
		padding: 0;
		color: black;
		border: none;
		border-radius: 2rem;
		transition: background-color 0.2s;

		&.search {
			right: 4.2rem;
		}

		img {
			display: block;
			width: 1.5rem;
			height: 1.5rem;
			margin: 0 auto;

			&:nth-child(2) {
				margin-top: -1.5rem;
			}
		}

		&:hover,
		&:focus {
			background-color: color.adjust(vars.$COLOR_T2, $lightness: +5%);
		}
	}
</style>
