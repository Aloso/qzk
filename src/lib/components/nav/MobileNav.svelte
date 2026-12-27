<script lang="ts">
	import { m } from '#lib/paraglide/messages.js'

	import type { Navigations } from '#lib/data/index.js'
	import { getLocale, localizeHref, setLocale } from '#lib/paraglide/runtime.js'
	import { afterNavigate } from '$app/navigation'
	import { page } from '$app/state'
	import { slide } from 'svelte/transition'
	import { isNavItem } from './navUtil'

	interface Props {
		url: string
		links: Navigations['header']
		open: boolean
		smaller: boolean
	}

	let { url, links, open, smaller }: Props = $props()
	let locale = getLocale()
	let openGroup = $state<number>()

	afterNavigate(() => {
		openGroup = undefined
	})

	function toggleGroup(i: number) {
		if (openGroup === i) {
			openGroup = undefined
		} else {
			openGroup = i
		}
	}

	function toggleLocale() {
		const locale = getLocale() === 'en' ? 'de' : 'en'
		localStorage.locale = locale
		setLocale(locale)
	}
</script>

{#if open}
	<nav class={{ smaller }} transition:slide>
		<div class="nav-inner">
			{#each links as link, i (i)}
				<div class={{ 'nav-group': true, extended: openGroup === i }}>
					<div class="nav-row">
						<a
							class={{ a: true, 'nav-link': true, active: isNavItem(link, url) }}
							href={localizeHref(link.href ?? '/')}
						>
							{link[locale]}
						</a>

						{#if link.children?.length}
							<button class="nav-extender" aria-label="Erweitern" onclick={() => toggleGroup(i)}>
							</button>
						{/if}
					</div>
					{#if openGroup === i}
						<div transition:slide>
							{#each link.children ?? [] as child (child)}
								<a class="a nav-child" href={localizeHref(child.href ?? '/')}>
									{child[locale]}
								</a>
							{/each}
						</div>
					{/if}
				</div>
			{/each}

			<div class="nav-group donation">
				<div class="nav-row">
					<a
						class="a nav-link button plain round glitter fancy-glitter"
						href={localizeHref('/spende')}
					>
						<i class="heart"></i>
						{m.donations_button()}
					</a>
				</div>
			</div>
			<div class="nav-group">
				<div class="nav-row">
					<a
						class="a nav-link"
						href={localizeHref(page.url.href, { locale: locale === 'en' ? 'de' : 'en' })}
						onclick={toggleLocale}
					>
						<img src="/globe.svg" alt=" " />
						{locale === 'en' ? 'Deutsch' : 'English'}
					</a>
				</div>
			</div>
		</div>
	</nav>
{/if}

<style lang="scss">
	nav {
		position: absolute;
		z-index: 3;
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		margin-top: -2.5px;
		width: 100%;
		height: calc(100dvh - 6.5rem);
		padding-bottom: 0.5rem;
		background-color: var(--orchid-light);
		overflow: auto;

		&::after {
			content: '';
			position: absolute;
			box-shadow: inset 0 -80px 40px -40px var(--orchid-light);
			left: 0;
			bottom: 0.5rem;
			width: 100%;
			height: 80px;
			pointer-events: none;
		}
	}

	.nav-inner {
		padding: 1.25rem;
		padding-bottom: 3rem;
		overflow: auto;

		.nav-group {
			border-radius: calc(12.5px + 1rem);
			box-shadow: 0 0 0 0 #fff2;
			transition:
				box-shadow 0.2s,
				padding-bottom 0.2s;
			padding-bottom: 0;

			&.donation {
				margin-top: 2rem;
			}

			&.extended {
				box-shadow: 0 0 0 3px var(--orchid-medium);
				padding-bottom: 0.7rem;

				.nav-extender {
					transform: rotate(0deg);
				}
			}
		}

		.nav-row {
			display: flex;
		}

		.nav-extender {
			flex-grow: 0;
			border: none;
			border-radius: 100px;
			box-shadow: inset 0 0 0 0.33rem var(--orchid-light);
			background-color: transparent;
			width: calc(2rem + 19px);
			margin: 3px;
			padding: 0;
			background-image: url('../../../assets/caret.svg');
			background-repeat: no-repeat;
			background-size: 25px;
			background-position: center center;
			transform: rotate(-90deg);
			transition: transform 0.2s;

			&:hover,
			&:focus {
				background-color: var(--orchid-medium);
			}
		}

		.a {
			border: none;
			background-color: transparent;
			font: inherit;
			text-align: left;
			color: var(--orchid-text);

			display: block;
			flex-grow: 1;
			padding: 1rem 1.2rem;
			text-decoration: none;
			font-weight: 500;
			font-size: 1.2rem;
			line-height: 25px;
			border-radius: calc(12.5px + 1rem);

			&.nav-child {
				display: block;
				overflow: hidden;
				margin: 0 0.7rem;
				border-radius: 20px;
				font-size: 1.05rem;
				line-height: 1;
				padding: 0.75rem 1.2rem;
			}

			&:hover,
			&:focus {
				background-color: var(--orchid-light-active);
			}

			img {
				width: 1.2rem;
				margin: 0 0.5rem 0 0;
				vertical-align: -0.1rem;
			}

			&.fancy-glitter {
				display: flex;
				flex-direction: row;
				align-items: center;
				gap: 1rem;
				background-color: var(--orchid-prominent);

				.heart {
					display: block;
					width: 20px;
					height: 20px;
					background-image: url('../../../assets/heart.svg');
					background-size: contain;
					transition: filter 0.2s;
				}

				&:hover,
				&:focus {
					background-color: var(--orchid-prominent-active);

					.heart {
						filter: brightness(0.8);
					}
				}
			}
		}
	}

	.heart {
		display: inline-block;
		width: 20px;
		height: 20px;
		background-image: url('../../../assets/heart.svg');
		background-size: contain;
		transition: filter 0.2s;
	}
</style>
