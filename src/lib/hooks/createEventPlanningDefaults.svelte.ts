import type { QuzEvent } from '#backend/event.ts'
import type { TimeVariant, WithSubmitter } from '#lib/events/types.js'

export interface FormValuesDescription {
	titleDe: string
	descDe: string
	titleEn: string
	descEn: string
	summaryDe: string
	summaryEn: string
}

export interface FormValuesPlace {
	placeType: 'QZ_1' | 'QZ_2' | 'PHYSICAL' | 'ONLINE'
	placeRoom: undefined | string
	placeName: string
	placeAddress: string
	placeUrl: string

	website: string
	pictureUrl: string
}

export interface FormValuesTime {
	times: FormTime[]
}

export interface FormTime {
	variant: TimeVariant
	start?: Date
	end?: Date
}

export interface FormValuesOrganisator {
	organizerName: string
	organizerEmail: string
	organizerPhone: string
	organizerWebsite: string
}

export interface FormValuesPersonalInfo {
	yourName: string
	yourEmail: string
}

export interface FormValuesOrgaNotes {
	orgaNotes: string
}

export interface FormValuesDecoration {
	color1: number
	color2: number
	blendImage: string
}

export type FormValues = FormValuesDescription &
	FormValuesPlace &
	FormValuesTime &
	FormValuesOrganisator &
	FormValuesPersonalInfo &
	FormValuesOrgaNotes &
	FormValuesDecoration

const emptyDefaults: FormValues = {
	titleDe: '',
	titleEn: '',
	descDe: '',
	descEn: '',
	summaryDe: '',
	summaryEn: '',
	times: [{ variant: 'day' }],
	placeType: 'QZ_1',
	placeRoom: undefined,
	placeName: '',
	placeAddress: '',
	placeUrl: '',
	organizerName: '',
	organizerEmail: '',
	organizerPhone: '',
	organizerWebsite: '',
	website: '',
	pictureUrl: '',
	yourName: '',
	yourEmail: '',
	orgaNotes: '',
	color1: -1,
	color2: -1,
	blendImage: 'confetti',
}

interface Options {
	preselectedDate?: string | null
}

export function createEventPlanningDefaults({ preselectedDate }: Options) {
	let defaults = $state(emptyDefaults)
	if (preselectedDate) {
		const start = new Date(preselectedDate)
		start.setHours(12, 0, 0, 0)
		defaults.times[0] = { variant: 'day', start }
	}

	return {
		get values() {
			return defaults
		},
		reset() {
			defaults = emptyDefaults
		},
		setToDraft(draft: QuzEvent & WithSubmitter & { allTimes?: QuzEvent['times'] }) {
			defaults = {
				titleDe: draft.titleDe,
				titleEn: draft.titleEn ?? '',
				descDe: draft.descDe,
				descEn: draft.descEn ?? '',
				summaryDe: draft.summaryDe ?? '',
				summaryEn: draft.summaryEn ?? '',
				times: (draft.allTimes ?? draft.times).map(time => ({ ...time })),
				placeType:
					draft.place.name === 'QZ_1' || draft.place.name === 'QZ_2'
						? draft.place.name
						: draft.place.type,
				placeRoom: draft.place.room,
				placeName: draft.place.name,
				placeAddress: draft.place.address ?? '',
				placeUrl: draft.place.url ?? '',
				organizerName: draft.organizer.name ?? '',
				organizerEmail: draft.organizer.email ?? '',
				organizerPhone: draft.organizer.phone ?? '',
				organizerWebsite: draft.organizer.website ?? '',
				website: draft.website ?? '',
				pictureUrl: draft.pictureUrl ?? '',
				yourName: draft.submitter.name,
				yourEmail: draft.submitter.email,
				orgaNotes: draft.orgaNotes ?? '',
				color1: draft.decoration?.colors[0] ?? -1,
				color2: draft.decoration?.colors[1] ?? -1,
				blendImage: draft.decoration?.blendImage ?? 'confetti',
			}
		},
	}
}
