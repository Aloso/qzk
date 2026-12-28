<script lang="ts">
	import type { QuzEvent } from '#backend/event.ts'
	import PlanningFormProfesh from '#lib/components/planning-form/PlanningFormProfesh.svelte'
	import { createEventFields } from '#lib/events/eventFormValues.js'
	import { m } from '#lib/paraglide/messages.js'
	import { localizeHref } from '#lib/paraglide/runtime.js'
	import { goto, refreshAll } from '$app/navigation'
	import { updateEvent } from '../../events.remote'

	type Status =
		| { type: 'ready' }
		| { type: 'submitting' }
		| { type: 'error'; message: string; missing?: boolean }

	let { data } = $props()

	const draft = $derived(createEventFields(data.event))

	let status = $state<Status>({ type: 'ready' })

	async function onSubmit(newEvent: Omit<QuzEvent, 'id' | 'state'>) {
		const { id, state } = data.event
		try {
			status = { type: 'submitting' }
			const updated = await updateEvent({ ...newEvent, id, state })
			if (!updated) {
				status = { type: 'error', message: m.event_edit_failed() }
				return
			}
			goto(localizeHref(`/veranstaltungen/${data.event.id}`))
		} catch (e) {
			if (e instanceof Error) {
				status = { type: 'error', message: e.message }
			}
		}
	}
</script>

<svelte:head>
	<title>{m.actions_edit()}: {data.event.titleDe} | Queeres Zentrum Kassel</title>
</svelte:head>

<svelte:document
	onvisibilitychange={() => {
		if (document.visibilityState === 'visible') refreshAll()
	}}
/>

{#if status.type === 'ready'}
	<PlanningFormProfesh {status} defaults={draft} {onSubmit} />
{:else if status.type === 'submitting'}
	<div style="text-align: center; margin: 4rem 0">{m.submitting()}</div>
{:else if status.type === 'error'}
	<div style="text-align: center; margin: 4rem 0; color: darkred">{status.message}</div>
{/if}
