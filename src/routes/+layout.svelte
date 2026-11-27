<script lang="ts">
	import type { Snippet } from 'svelte'

	import ImportantInfo from '#lib/components/ImportantInfo.svelte'
	import Footer from '#lib/components/nav/Footer.svelte'
	import Header from '#lib/components/nav/Header.svelte'
	import SearchWrapper from '#lib/components/search/SearchWrapper.svelte'
	import type { Navigations } from '#lib/data/index.js'
	import {
		extractLocaleFromNavigator,
		getLocale,
		locales,
		localizeHref,
		setLocale,
	} from '#lib/paraglide/runtime.js'
	import { page } from '$app/state'
	import './styles.scss'

	interface Props {
		data: {
			wide: boolean
			navigations: Navigations
			importantInfo?: {
				de?: string[]
				en?: string[]
			}
		}
		children: Snippet
	}

	let { data, children }: Props = $props()
	const locale = getLocale()
	const otherLocale = locale === 'de' ? 'en' : 'de'

	let importantInfo = $derived(
		locale === 'de' ? data.importantInfo?.de : (data.importantInfo?.en ?? data.importantInfo?.de),
	)

	if (globalThis.location && globalThis.location.host === 'www.queereszentrumkassel.de') {
		globalThis.location.replace(globalThis.location.href.replace(/www\./, ''))
	}

	$effect(() => {
		page.url
		const storedLocale = localStorage.locale
		if (storedLocale) {
			if (locale !== storedLocale) {
				setLocale(storedLocale)
			}
		} else {
			const preferredLocale = extractLocaleFromNavigator()
			if (preferredLocale && preferredLocale !== locale) {
				localStorage.locale = preferredLocale
				setLocale(preferredLocale)
			}
		}
	})
</script>

<svelte:head>
	<link
		rel="alternate"
		hrefLang={otherLocale}
		href={localizeHref(page.url.pathname, { locale: otherLocale })}
	/>
	<link rel="alternate" hrefLang="x-default" href={localizeHref(page.url.pathname, { locale })} />
</svelte:head>

<div style="display:none">
	{#each locales as locale (locale)}
		<a href={localizeHref(page.url.pathname, { locale })}>{locale}</a>
	{/each}
</div>

<div class="app">
	<Header url={page.url.pathname} links={data.navigations.header} />

	{#if importantInfo}
		<ImportantInfo info={importantInfo} />
	{/if}

	{#if data.wide}
		{@render children()}
	{:else}
		<main>
			{@render children()}
		</main>
	{/if}

	<Footer links={data.navigations.footer} />

	<SearchWrapper />
</div>

<style>
	.app {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	main {
		flex: 1;
		display: flex;
		flex-direction: column;
		padding: 1rem;
		width: 100%;
		max-width: 72rem;
		margin: 0 auto;
		box-sizing: border-box;
		position: relative;
		z-index: 1;
	}
</style>
