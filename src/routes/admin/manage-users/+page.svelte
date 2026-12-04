<script lang="ts">
	import { canEditProfile } from '#backend/permissions.js'
	import type { User } from '#backend/user.ts'
	import { refreshAll } from '$app/navigation'
	import { changeUser, createUser, removeUser } from './data.remote'

	let { data } = $props()

	let changingUserId = $state<string>()
	let creatingUser = $state(false)

	const roleTranslations: Record<User['roles'][number], string> = {
		userManager: 'User-Verwaltung',
		coordinator: 'Event-Verwaltung',
		groupLead: 'Gruppenverantwortliche*r',
		webmaster: 'Webmaster',
	}

	async function deleteSelectedUser() {
		if (confirm('User wirklich endgültig löschen?')) {
			await removeUser({ userId: changingUserId! })
			changingUserId = undefined
			refreshAll()
		}
	}
</script>

<h1>User-Verwaltung</h1>

<p>
	<button class="create-button" onclick={() => (creatingUser = true)}>Neuen User erstellen</button>
</p>

<p>Klicke auf einen Namen, und den User zu bearbeiten.</p>

<div class="scroll-table-container">
	<table>
		<thead>
			<tr>
				<th>Erstellt</th>
				<th>Name</th>
				<th>E-Mail</th>
				<th>Rollen</th>
			</tr>
		</thead>
		<tbody>
			{#each data.users as user (user.id)}
				<tr>
					<td>{user.created.toLocaleDateString()}</td>
					<td>
						{#if canEditProfile(data.user, user)}
							<button
								type="button"
								class="name-button"
								onclick={() => {
									changingUserId = user.id
									changeUser.fields.set({
										id: user.id,
										email: user.email.endsWith('@dummy.qzk.pages.dev') ? '' : user.email,
										name: user.name,
										isCoordinator: user.roles.includes('coordinator'),
										isGroupLead: user.roles.includes('groupLead'),
										isUserManager: user.roles.includes('userManager'),
										isWebmaster: user.roles.includes('webmaster'),
									})
								}}
							>
								{user.name}
							</button>
						{:else}
							{user.name}
						{/if}
					</td>
					<td>{user.email.endsWith('@dummy.qzk.pages.dev') ? undefined : user.email}</td>
					<td>
						{#each user.roles as role (role)}
							<div>{roleTranslations[role]}</div>
						{/each}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

{#if changingUserId}
	<dialog
		class="edit-modal"
		onclick={e => {
			if (e.target instanceof HTMLDialogElement) {
				e.target.close()
				changingUserId = undefined
			}
		}}
		{@attach d => d.showModal()}
	>
		<div class="modal-inner">
			<h2>User bearbeiten</h2>
			<form
				{...changeUser.enhance(async form => {
					try {
						if (await form.submit()) {
							form.element.reset()
							changingUserId = undefined
							await refreshAll()
						}
					} catch {
						// do nothing
					}
				})}
			>
				<input {...changeUser.fields.id.as('hidden', changingUserId)} />

				<label for="name">Name:</label>
				<input id="name" {...changeUser.fields.name.as('text')} />
				{#each changeUser.fields.name.issues() as issue (issue)}
					<p class="error">{issue.message}</p>
				{/each}

				<label for="email">E-Mail-Adresse:</label>
				<input id="email" {...changeUser.fields.email.as('email')} />
				{#each changeUser.fields.email.issues() as issue (issue)}
					<p class="error">{issue.message}</p>
				{/each}

				<p>Rollen:</p>
				<label>
					<input {...changeUser.fields.isUserManager.as('checkbox')} />
					{roleTranslations.userManager}
				</label>

				<label>
					<input {...changeUser.fields.isCoordinator.as('checkbox')} />
					{roleTranslations.coordinator}
				</label>

				<label>
					<input {...changeUser.fields.isGroupLead.as('checkbox')} />
					{roleTranslations.groupLead}
				</label>

				{#if data.user?.roles.includes('webmaster')}
					<label>
						<input {...changeUser.fields.isWebmaster.as('checkbox')} />
						{roleTranslations.webmaster}
					</label>
				{/if}

				<div class="dialog-controls">
					<button type="button" class="form-button" onclick={() => (changingUserId = undefined)}>
						Abbruch
					</button>
					<button type="button" class="form-button delete" onclick={deleteSelectedUser}>
						Löschen
					</button>
					<button type="submit" class="form-button" disabled={!!changeUser.pending}>
						Speichern
					</button>
				</div>
				{#each changeUser.fields.allIssues() as issue (issue)}
					{#if !issue.path.length}
						<p class="error">{issue.message}</p>
					{/if}
				{/each}
			</form>
		</div>
	</dialog>
{/if}

{#if creatingUser}
	<dialog
		class="edit-modal"
		onclick={e => {
			if (e.target instanceof HTMLDialogElement) {
				e.target.close()
				creatingUser = false
			}
		}}
		{@attach d => d.showModal()}
	>
		<div class="modal-inner">
			<h2>Neuen User erstellen</h2>
			<form
				{...createUser.enhance(async form => {
					try {
						if (await form.submit()) {
							form.element.reset()
							creatingUser = false
						}
					} catch {
						// do nothing
					}
				})}
			>
				<label for="name">Name:</label>
				<input id="name" {...createUser.fields.name.as('text')} />
				{#each createUser.fields.name.issues() as issue (issue)}
					<p class="error">{issue.message}</p>
				{/each}

				<label for="email">E-Mail-Adresse:</label>
				<input id="email" {...createUser.fields.email.as('email')} />
				{#each createUser.fields.email.issues() as issue (issue)}
					<p class="error">{issue.message}</p>
				{/each}

				<p>Rollen:</p>
				<label>
					<input {...createUser.fields.isCoordinator.as('checkbox', false)} />
					{roleTranslations.coordinator}
				</label>

				<label>
					<input {...createUser.fields.isUserManager.as('checkbox', false)} />
					{roleTranslations.userManager}
				</label>

				<label>
					<input {...createUser.fields.isGroupLead.as('checkbox', false)} />
					{roleTranslations.groupLead}
				</label>

				{#if data.user?.roles.includes('webmaster')}
					<label>
						<input {...createUser.fields.isWebmaster.as('checkbox', false)} />
						{roleTranslations.webmaster}
					</label>
				{/if}

				<div class="dialog-controls">
					<button type="button" class="form-button" onclick={() => (creatingUser = false)}>
						Abbruch
					</button>
					<button type="submit" class="form-button" disabled={!!createUser.pending}>
						Speichern
					</button>
				</div>
				{#each createUser.fields.allIssues() as issue (issue)}
					{#if !issue.path.length}
						<p class="error">{issue.message}</p>
					{/if}
				{/each}
			</form>
		</div>
	</dialog>
{/if}

<style lang="scss">
	@use '../../vars';

	h1 {
		margin: 0;
		font-size: 2rem;
	}

	.scroll-table-container {
		overflow: auto;
	}

	table {
		display: table;
		border-collapse: collapse;
		height: 1px;
		width: 100%;
		min-width: 640px;

		th {
			background-color: #ceebff;
			padding: 0.4rem 0.5rem;
			border: 1px solid #0003;
		}

		td {
			padding: 0.4rem 0.5rem;
			border: 1px solid #0003;
			height: 100%;
		}
	}

	.name-button {
		box-sizing: border-box;
		display: block;
		width: calc(100% + 1rem);
		height: calc(100% + 0.8rem);
		border: none;
		text-decoration: underline 2px;
		background-color: transparent;
		font: inherit;
		text-align: left;
		cursor: pointer;
		margin: -0.4rem -0.5rem;
		padding: 0.4rem 0.5rem;
		transition: background-color 0.2s;

		&:hover,
		&:focus {
			background-color: #ceebff;
		}
	}

	.edit-modal {
		box-sizing: border-box;
		position: fixed;
		z-index: 10000000;
		top: 10rem;
		left: 0;
		right: 0;
		margin-inline: auto;
		width: 100%;
		max-width: 600px;
		min-height: 50%;
		margin: 0 auto;
		padding: 0;
		box-shadow:
			0 0.5rem 2rem #0002,
			0 0 0.2rem #0001;
		background-color: white;
		border: none;
		border-radius: 2rem;

		&[open] {
			display: flex;
			flex-direction: column;
		}

		@media (max-width: vars.$DESKTOP_BP) {
			top: unset;
			bottom: 0;
			border-radius: 2rem 2rem 0 0;
			box-shadow:
				0 -0.5rem 2rem #0002,
				0 0 0.2rem #0001;
		}
	}

	.modal-inner {
		padding: 2rem;
		flex: 1;
	}

	h2 {
		margin-top: 0;
		font-size: 1.8rem;
	}

	input:not([type='checkbox']) {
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

	label {
		display: block;
		margin: 1rem 0 0 0;

		&:first-child {
			margin-top: 0;
		}
	}

	.dialog-controls {
		margin: 1rem 0 0 0;
		display: flex;
		gap: 1rem;
	}

	.form-button {
		display: block;
		margin: 0;
		padding: 0.5rem;
		font: inherit;
		width: 100%;
		box-sizing: border-box;
		background-color: white;
		border: 2px solid #b3b3b3;
		border-radius: 5px;

		&:hover,
		&:focus {
			border-color: var(--color-link);
			outline: none;
		}

		&[type='submit'] {
			background-color: #a3daff;
			border-color: #88c3eb;
		}

		&.delete {
			background-color: #ff7777;
			border-color: red;
		}
	}

	.error {
		color: #cd0000;
		font-size: 1rem;
		margin: 0;
	}

	.create-button {
		font: inherit;
		font-size: 1rem;
		padding: 0.25rem 0.5rem;
		border: 2px solid #ddd;
		border-radius: 0.25rem;
	}
</style>
