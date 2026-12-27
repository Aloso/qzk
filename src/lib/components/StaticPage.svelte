<script lang="ts">
	import type { StaticPageTransformed } from '#lib/data/index.js'
	import { page } from '$app/state'
	import { error } from '@sveltejs/kit'

	import { m } from '#lib/paraglide/messages.js'
	import { getLocale } from '#lib/paraglide/runtime.js'
	import ContactForm from './ContactForm.svelte'
	import IgFeed from './IgFeed.svelte'
	import NewsletterSignup from './NewsletterSignup.svelte'
	import YouTubeVideo from './YouTubeVideo.svelte'

	let { data }: { data: StaticPageTransformed } = $props()
	let locale = getLocale()

	let headings = $derived(locale === 'en' ? (data.headingsEn ?? data.headings) : data.headings)
	let omitFirst = $derived(headings[0]?.level === 1 && headings[0].text === data.name)
	let tocItems = $derived(omitFirst ? headings.slice(1) : headings)
	let hasToc = $derived(tocItems.length > 3)
	let tocHasH1 = $derived(tocItems.some(it => it.level === 1))

	// TODO: This is duplicated in FormattedContent.svelte
</script>

{#if omitFirst || headings[0]?.level !== 1}
	<h1 class="top-level-h1">{locale === 'en' ? (data.nameEn ?? data.name) : data.name}</h1>
{/if}

<div class="layout" class:hasToc>
	{#if hasToc}
		<button
			class="toc-button"
			data-label-open={m.table_of_contents_hide()}
			data-label-closed={m.table_of_contents_show()}
		>
			<svg class="toc-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
				<path
					stroke="currentColor"
					stroke-linecap="round"
					stroke-width="4"
					d="M3,3L11,3 M3,12L21,12 M3,21L18,21"
				/>
			</svg>
			{m.table_of_contents_show()}
		</button>
		<div class="toc mobile-hidden">
			<h2>{m.table_of_contents()}</h2>
			<ul lang={locale === 'en' && data.contentEn ? 'en' : 'de-DE'}>
				{#each tocItems as { level, text, id } (id)}
					<li class="toc-item" style="--level: {tocHasH1 ? level - 1 : level - 2}">
						<a href="#{id}">{text}</a>
					</li>
				{/each}
			</ul>
		</div>
		<script>
			;(() => {
				const btn = document.querySelector('.toc-button')
				const toc = document.querySelector('.toc')

				if (btn && toc) {
					if (window.matchMedia('(max-width: 78rem)').matches) {
						btn.setAttribute('aria-expanded', 'false')
					}

					btn.addEventListener('click', () => {
						const isHidden = toc.classList.contains('mobile-hidden')
						if (isHidden) {
							toc.classList.remove('mobile-hidden')
							btn.setAttribute('aria-expanded', 'true')
							btn.lastChild.textContent = btn.dataset.labelOpen
						} else {
							toc.classList.add('mobile-hidden')
							btn.setAttribute('aria-expanded', 'false')
							btn.lastChild.textContent = btn.dataset.labelClosed
						}
					})
				}
			})()
		</script>
	{/if}

	<section class="main-section" lang={locale === 'en' && data.contentEn ? 'en' : 'de-DE'}>
		{#each locale === 'en' ? (data.contentEn ?? data.content) : data.content as part, i (i)}
			{#if typeof part === 'string'}
				<section class:omitFirst={omitFirst && i === 0}>
					{@html part}
				</section>
			{:else if part.type === 'contact-form'}
				<ContactForm
					nextLink="https://{page.url
						.host}/email/gesendet?context=CONTACT_FORM&backLink={encodeURIComponent(page.url.href)}"
				/>
			{:else if part.type === 'instagram-profile'}
				<IgFeed />
			{:else if part.type === 'newsletter-signup'}
				<NewsletterSignup />
			{:else if part.type === 'youtube'}
				{#if typeof part.param === 'string'}
					<YouTubeVideo videoId={part.param} />
				{:else}
					{error(500, 'YouTube video has no video ID')}
				{/if}
			{/if}
		{/each}
	</section>
</div>

<style lang="scss">
	@use '../../routes/vars';

	@media (max-width: vars.$BREAKPOINT_XXL) {
		.mobile-hidden {
			display: none;
		}
	}

	.top-level-h1 {
		margin-bottom: 1rem;
	}

	.layout {
		display: flex;
		gap: 1rem 4rem;

		&.hasToc {
			flex-direction: row-reverse;
		}
	}

	.main-section {
		max-width: calc(100vw - 2rem);
	}

	section {
		flex-grow: 2;
		max-width: 46rem;

		&.omitFirst > :global(h1:first-child) {
			display: none;
		}
	}

	.toc-button {
		display: none;
		gap: 0.5rem;
		font-family: inherit;
		font-size: 1.1rem;
		font-weight: 500;
		padding: 0.5rem 0.6rem;
		margin: 0;
		color: #333;
		background-color: #eee;
		border-radius: 10px;
		border: none;
		align-self: start;
		align-items: center;
		text-align: left;

		.toc-icon {
			width: 0.75rem;
			height: 0.75rem;
			flex-shrink: 0;
		}

		&:hover,
		&:focus {
			background-color: #ddd;
		}

		@media (max-width: vars.$BREAKPOINT_XXL) {
			display: flex;
		}
	}

	.toc {
		flex-grow: 1;
		width: 21rem;
		max-width: 46rem;
		margin-top: 1.2rem;
		position: sticky;
		top: 5rem;
		align-self: start;

		h2 {
			font-family: inherit;
			font-size: 1.5rem;
			margin: 0 0 1rem 0;
		}

		ul {
			margin: 0;
			padding: 0;
			list-style: none;
			font-size: 1.05rem;
		}

		.toc-item {
			margin: 0.6rem 0;
			line-height: 1.3rem;
			padding-left: calc(22px * var(--level, 0));

			&:last-child {
				margin-bottom: 0;
			}

			a {
				text-decoration: none;

				&:hover,
				&:focus {
					text-decoration: underline 2px;
					text-decoration-color: var(--color-link-accent);
				}
			}
		}
	}

	@media (max-width: vars.$BREAKPOINT_XXL) {
		.layout.hasToc {
			flex-direction: column;
			align-items: start;
		}

		.toc {
			position: static;
			background-color: #f5f5f5;
			border: 1px solid #ccc;
			border-radius: 1rem;
			padding: 1rem 1.2rem;
			width: auto;

			h2 {
				font-size: 1.3rem;
			}
		}
	}
</style>
