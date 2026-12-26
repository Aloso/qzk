<script lang="ts">
	import { setPassword } from './data.remote'

	let { data } = $props()
</script>

<svelte:head>
	<title>Neuer Account | Queeres Zentrum Kassel</title>
</svelte:head>

<h1>Account freischalten</h1>

<p>Hallo {data.userName},</p>
<p>Bitte lege ein Passwort fest.</p>

<form {...setPassword}>
	<input {...setPassword.fields.userName.as('hidden', data.userName)} />
	<input {...setPassword.fields.token.as('hidden', data.token)} />

	<label class="block">
		Passwort:
		<input {...setPassword.fields.newPassword.as('password')} />
	</label>
	{#each setPassword.fields.newPassword.issues() as issue (issue)}
		<p class="error">{issue.message}</p>
	{/each}

	<label class="block">
		Passwort wiederholen:
		<input {...setPassword.fields.repeatPassword.as('password')} />
	</label>
	{#each setPassword.fields.repeatPassword.issues() as issue (issue)}
		<p class="error">{issue.message}</p>
	{/each}

	<button type="submit" class="primary" disabled={!!setPassword.pending}>Passwort setzen</button>
</form>

<style lang="scss">
	h1 {
		text-align: center;
		font-size: 2rem;
	}

	form {
		display: block;
		margin: max(0px, 45vh - 500px) auto 0;
	}

	label {
		display: block;
		margin: 1rem 0;
	}

	input {
		margin: 0.5rem 0 0 0;

		&.error {
			border-color: red;
		}
	}

	button {
		display: block;
	}

	.error {
		color: red;
		font-size: 1rem;
		margin: 0 0 1rem 0;
	}
</style>
