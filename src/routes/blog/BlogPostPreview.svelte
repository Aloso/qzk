<script lang="ts">
	import Image from '#lib/components/Image.svelte'
	import type { BlogPostPreviewTransformed, PersonPreview } from '#lib/data/index.js'
	import { m } from '#lib/paraglide/messages.js'
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import PublishDate from './PublishDate.svelte'

	interface Props {
		post: BlogPostPreviewTransformed
		withImage?: boolean
		large?: boolean
	}

	let { post, withImage, large }: Props = $props()
	let imgSize = $derived(large ? 250 : 150)

	function createAuthors(authors: PersonPreview[]) {
		let authorsConcat = authors
			.slice(0, 2)
			.map(a => a.name)
			.join(', ')
		if (authors.length > 2) {
			authorsConcat += ', …'
		}
		return authorsConcat || m.blog_by_unknown()
	}
</script>

<div class="blogPost" class:large>
	{#if withImage}
		<Image class="BlogPostPreview-photo" img={post.photo} width={imgSize} height={imgSize} />
	{/if}
	<div class="right">
		<h3 class="small-title">
			<a class="title-link" href={localizeHref(`/blog/${post.published}/${post.slug}`)}>
				{post.title}
			</a>
		</h3>
		<div class="published">
			<PublishDate date={post.published} /> · {m.blog_by({ date: createAuthors(post.authors) })}
		</div>
		<div class="teaser smaller-paragraphs">
			{@html post.teaser}
		</div>
		<a class="open-link" href={localizeHref(`/blog/${post.published}/${post.slug}`)}>
			{m.blog_open()}
		</a>
	</div>
</div>

<style lang="scss">
	@use '../vars';

	.blogPost {
		display: flex;
		gap: 1rem 2rem;
		margin: 0 0 1rem 0;
	}

	:global(.BlogPostPreview-photo) {
		border-radius: 30px;
		flex-shrink: 0;
		flex-grow: 0;
	}

	.right {
		flex-grow: 1;
		flex-shrink: 1;
	}

	.published {
		color: #666;
	}

	.title-link {
		color: inherit;
		text-decoration: none;

		&:hover,
		&:focus {
			color: var(--color-link);
			text-decoration: var(--link-decoration-hover);
		}
	}

	.small-title {
		font-family: inherit;
		font-weight: 600;
		margin: 0 0 0.5rem 0;
		font-size: 1.1rem;

		@media (min-width: 78.01rem) {
			font-size: 1.2rem;

			.large & {
				font-size: 1.4rem;
			}
		}
	}

	@media (max-width: 48rem) {
		.blogPost {
			flex-direction: column;
		}

		:global(.BlogPostPreview-photo) {
			width: min(250px, 80%);
			height: auto;
		}
	}

	.open-link {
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
</style>
