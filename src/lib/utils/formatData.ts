import type { QuzEvent } from '#backend/event.ts'
import { m } from '#lib/paraglide/messages.js'

export function formatPlaceWithRoom(place: QuzEvent['place']) {
	switch (place.type) {
		case 'PHYSICAL':
			if (place.name === 'QZ_1' || place.name === 'QZ_2') {
				return `${formatRoom(place.room)} (${place.name === 'QZ_2' ? m.pf_place_qz_2() : m.pf_place_qz_1()})`
			} else {
				return place.name
			}
		case 'ONLINE':
			return m.event_online()
	}
}

export function formatPlace(place: QuzEvent['place']) {
	switch (place.type) {
		case 'PHYSICAL':
			if (place.name === 'QZ_1' || place.name === 'QZ_2') {
				return m.pf_place_qz()
			} else {
				return place.name
			}
		case 'ONLINE':
			return m.event_online()
	}
}

export function formatRoom(room: QuzEvent['place']['room']) {
	switch (room) {
		// legacy (stringly typed)
		case 'Ganzes Zentrum':
		case '*innen-Raum':
		case 'Gelber Raum':
		case 'Blauer Raum':
		case 'Rückzugsraum':
			return room

		// new format
		case 'QZ_1.0':
			return m.pf_place_qz_1_0()
		case 'QZ_1.1':
			return m.pf_place_qz_1_1()
		case 'QZ_1.2':
			return m.pf_place_qz_1_2()
		case 'QZ_1.3':
			return m.pf_place_qz_1_3()
		case 'QZ_1.4':
			return m.pf_place_qz_1_4()
		case 'QZ_2.0':
			return m.pf_place_qz_2_0()
		case 'QZ_2.1':
			return m.pf_place_qz_2_1()
		case 'QZ_2.2':
			return m.pf_place_qz_2_2()
		case 'QZ_2.3':
			return m.pf_place_qz_2_3()
		case 'QZ_2.4':
			return m.pf_place_qz_2_4()
		default:
			return room ?? ''
	}
}
