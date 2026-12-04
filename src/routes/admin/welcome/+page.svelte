<script lang="ts">
	import { saveUser, updatePassword } from './data.remote'
	let { data } = $props()
</script>

<h1>Admin-Bereich</h1>
<p>Hallo, {data.user?.name}!</p>

<details name="profile-details">
	<summary>Profil bearbeiten</summary>
	<form {...saveUser}>
		<label for="name">Name:</label>
		<input id="name" class="text-input" {...saveUser.fields.name.as('text', data.user?.name)} />
		{#each saveUser.fields.name.issues() as issue (issue)}
			<p class="error">{issue.message}</p>
		{/each}

		<label for="email">E-Mail-Adresse:</label>
		<input id="email" class="text-input" {...saveUser.fields.email.as('email', data.userEmail)} />
		{#each saveUser.fields.email.issues() as issue (issue)}
			<p class="error">{issue.message}</p>
		{/each}

		<button type="submit" disabled={!!saveUser.pending}>Speichern</button>

		<p class="info">
			<b>Hinweis</b>: Wenn du deinen Namen änderst, wirst du danach einmal ausgeloggt.
		</p>

		{#if saveUser.result}
			<p class="success">Profil erfolgreich gespeichert!</p>
		{/if}
	</form>
</details>

<details name="profile-details">
	<summary>Passwort ändern</summary>

	<form {...updatePassword}>
		<label for="oldPassword">Bisheriges Passwort:</label>
		<input
			id="oldPassword"
			class="text-input"
			{...updatePassword.fields.oldPassword.as('password')}
		/>
		{#each updatePassword.fields.oldPassword.issues() as issue (issue)}
			<p class="error">{issue.message}</p>
		{/each}

		<label for="newPassword">Neues Passwort:</label>
		<input
			id="newPassword"
			class="text-input"
			{...updatePassword.fields.newPassword.as('password')}
		/>
		{#each updatePassword.fields.newPassword.issues() as issue (issue)}
			<p class="error">{issue.message}</p>
		{/each}

		<label for="repeatPassword">Passwort bestätigen:</label>
		<input
			id="repeatPassword"
			class="text-input"
			{...updatePassword.fields.repeatPassword.as('password')}
		/>
		{#each updatePassword.fields.repeatPassword.issues() as issue (issue)}
			<p class="error">{issue.message}</p>
		{/each}

		<button type="submit" disabled={!!saveUser.pending}>Aktualisieren</button>

		<p class="info"><b>Hinweis</b>: Du wirst nach dem Aktualisieren ausgeloggt.</p>
	</form>
</details>

<style lang="scss">
	h1 {
		margin: 0;
		font-size: 2rem;
	}

	details {
		margin-block: 5px;
		max-width: 600px;
		border-radius: 0.5rem;
		transition: background-color 0.2s;

		&:hover,
		&:focus,
		&[open] {
			background-color: #ceebff;
		}

		&[open] summary {
			border-bottom: 2px solid white;
		}

		> form {
			padding: 1rem;
		}
	}

	summary {
		font-size: 1.1rem;
		cursor: pointer;
		color: var(--color-link);
		padding: 0.5rem 1rem;
	}

	label {
		display: block;
		margin: 1rem 0 0 0;

		&:first-child {
			margin-top: 0;
		}
	}

	.text-input {
		display: block;
		margin: 5px 0;
		padding: 0.25rem 0.5rem;
		font: inherit;
		width: 100%;
		box-sizing: border-box;
		background-color: white;
		border: 2px solid #a2d4f6;
		border-radius: 5px;

		&:hover,
		&:focus {
			border-color: var(--color-link);
			outline: none;
		}
	}

	button[type='submit'] {
		display: block;
		margin: 1rem 0 0 0;
		padding: 0.25rem 0.5rem;
		font: inherit;
		width: 100%;
		box-sizing: border-box;
		background-color: #a3daff;
		border: 2px solid #88c3eb;
		border-radius: 5px;

		&:hover,
		&:focus {
			border-color: var(--color-link);
			outline: none;
		}
	}

	.error {
		color: #cd0000;
		font-size: 1rem;
		margin: 0;
	}

	.success {
		margin: 1rem 0 0 0;
		font-size: 1rem;
	}

	.info {
		text-align: center;
		font-size: 1rem;
		margin-bottom: 0;
		text-wrap: balance;
	}
</style>
