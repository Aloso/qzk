<script lang="ts">
	import FormattedContent from '#lib/components/FormattedContent.svelte'
	import Image from '#lib/components/Image.svelte'
	import { m } from '#lib/paraglide/messages.js'
	import Authors from '../../Authors.svelte'
	import BlogPostPreview from '../../BlogPostPreview.svelte'
	import PublishDate from '../../PublishDate.svelte'

	let { data } = $props()
</script>

<svelte:head>
	<title>{data.title} | Queeres Zentrum Kassel</title>
</svelte:head>

<h1>{data.title}</h1>

<div class="layout">
	<div class="mainbar">
		<div class="published"><PublishDate date={data.published} withDescription /></div>
		<Authors authors={data.authors} />
		<Image class="BlogPost-photo" img={data.photo} width={800} />
		<FormattedContent parts={data.parts} lang={data.lang} />
	</div>

	{#if data.related.length > 0}
		<div class="sidebar">
			<h2 class="sidebar-title">{m.blog_sidebar_more_posts()}</h2>
			<div class="blog-posts">
				{#each data.related as post (post.slug)}
					<BlogPostPreview {post} />
				{/each}
			</div>
		</div>
	{/if}
</div>

<style lang="scss">
	@use '../../../vars';

	.layout {
		display: flex;
		gap: 2rem 4rem;

		:global(p) {
			line-height: 1.7;
		}

		@media (max-width: vars.$BREAKPOINT_XXL) {
			flex-direction: column;
		}
	}

	.published {
		margin-bottom: 1rem;
	}

	.mainbar {
		width: 46rem;
		max-width: 46rem;

		@media (max-width: vars.$BREAKPOINT_XXL) {
			width: auto;
		}
	}

	.sidebar {
		width: 23rem;
		margin: 2.8rem 0 0;

		:global(h3) {
			font-size: 1.2rem;
		}

		@media (max-width: vars.$BREAKPOINT_XXL) {
			width: auto;
			max-width: 46rem;
			margin-top: 0;
			border-top: 2px solid #ccc;

			:global(h3) {
				font-size: 1.5rem;
			}
		}

		.blog-posts {
			display: flex;
			flex-direction: column;
			gap: 1.5rem;
		}
	}

	@media (min-width: calc(vars.$BREAKPOINT_XXL + 0.01rem)) {
		.sidebar-title {
			font-size: 1.33rem;
			font-weight: 600;
			margin-bottom: 1em;
		}
	}

	:global(.BlogPost-photo) {
		border-radius: 30px;
		margin-bottom: 1rem;
		width: 100%;
		max-width: 46rem;
		height: auto;
	}
</style>
