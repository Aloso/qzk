<script lang="ts">
	import StaticPage from '#lib/components/StaticPage.svelte'
	import StaticPageHeader from '#lib/components/StaticPageHeader.svelte'

	let { data } = $props()
</script>

<StaticPageHeader {...data} />
<StaticPage {data} />
