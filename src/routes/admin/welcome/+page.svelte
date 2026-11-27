<script lang="ts">
	let { data } = $props()
</script>

<h1>Admin-Bereich</h1>
<p>Hallo, {data.username}!</p>
<p>
	Hier kannst du Veranstaltungen verwalten. In Zukunft kannst du hier auch Accounts anlegen und
	verwalten.
</p>

<style lang="scss">
	h1 {
		margin: 0;
	}
</style>
