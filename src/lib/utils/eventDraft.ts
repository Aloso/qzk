import type { QuzEvent } from '#backend/event.ts'
import type { FormValues } from '#lib/hooks/createEventPlanningDefaults.svelte.ts'

export function getPlace(vals: FormValues): QuzEvent['place'] {
	return {
		name: vals.placeType === 'QZ_1' || vals.placeType === 'QZ_2' ? vals.placeType : vals.placeName,
		type: vals.placeType === 'QZ_1' || vals.placeType === 'QZ_2' ? 'PHYSICAL' : vals.placeType,
		address: getAddress(vals.placeType, vals.placeAddress),
		url: vals.placeType === 'ONLINE' ? vals.placeUrl || undefined : undefined,
		room: vals.placeType === 'QZ_1' || vals.placeType === 'QZ_2' ? vals.placeRoom : undefined,
	}
}

function getAddress(placeType: FormValues['placeType'], placeAddress?: string) {
	return placeType === 'QZ_1'
		? 'Mauerstraße 11\n34117 Kassel'
		: placeType === 'QZ_2'
			? 'Kurfürstenstraße 1\n34117 Kassel'
			: placeAddress
}

export function getOrganizer(vals: FormValues): QuzEvent['organizer'] {
	return {
		name: vals.organizerName === '' ? undefined : vals.organizerName,
		email: vals.organizerEmail === '' ? undefined : vals.organizerEmail,
		phone: vals.organizerPhone === '' ? undefined : vals.organizerPhone,
		website: vals.organizerWebsite === '' ? undefined : vals.organizerWebsite,
	}
}
