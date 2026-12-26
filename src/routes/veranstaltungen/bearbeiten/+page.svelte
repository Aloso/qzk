<script lang="ts">
	import type { EventState, QuzEvent } from '#backend/event.ts'
	import PlanningFormProfesh from '#lib/components/planning-form/PlanningFormProfesh.svelte'
	import type { Event, WithSubmitter } from '#lib/events/types.js'
	import { createEventPlanningDefaults } from '#lib/hooks/createEventPlanningDefaults.svelte.js'
	import { m } from '#lib/paraglide/messages.js'
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import { goto } from '$app/navigation'
	import { error, isHttpError } from '@sveltejs/kit'
	import { onMount } from 'svelte'
	import { getEventForEditing, updateEvent } from '../events.remote'

	type Status =
		| { type: 'ready' }
		| { type: 'submitting' }
		| { type: 'error'; message: string; missing?: boolean }

	const defaults = createEventPlanningDefaults({})
	let loggedIn = $state<boolean>()
	onMount(() => {
		loggedIn = !!localStorage.loggedIn
	})

	let event = $state<Event & WithSubmitter>()
	let evState = $state<EventState>('draft')
	let status = $state<Status>({ type: 'ready' })

	onMount(async () => {
		const params = new URLSearchParams(location.search)
		evState = (params.get('state') as EventState) ?? 'draft'
		const key = params.get('key') ?? error(404)

		try {
			const eventForEditing = await getEventForEditing(key)
			event = eventForEditing
			defaults.setToDraft(eventForEditing)
		} catch (e) {
			if (isHttpError(e) && e.status === 401) {
				status = { type: 'error', message: 'Keine Berechtigung!' }
			} else {
				status = { type: 'error', message: 'Veranstaltung konnte nicht geladen werden' }
			}
		}
	})

	async function onSubmit(newEvent: Omit<QuzEvent, 'id' | 'state'>) {
		if (event?.id && (loggedIn || evState !== 'public')) {
			try {
				status = { type: 'submitting' }
				const updated = await updateEvent({ ...newEvent, id: event.id, state: evState })
				if (!updated) {
					status = { type: 'error', message: m.event_edit_failed() }
					return
				}
				goto(localizeHref(`/veranstaltungen/${event.id}`))
			} catch (e) {
				if (e instanceof Error) {
					status = { type: 'error', message: e.message }
				}
			}
		}
	}
</script>

<svelte:head>
	<title>{m.actions_edit()}: {event?.titleDe ?? m.loading()} | Queeres Zentrum Kassel</title>
</svelte:head>

{#if event}
	<PlanningFormProfesh {status} defaults={defaults.values} {onSubmit} />
{:else if status.type === 'error'}
	<div style="text-align: center; margin: 4rem 0; color: darkred">{status.message}</div>
{:else}
	<div style="text-align: center; margin: 4rem 0">{m.loading()}</div>
{/if}
