import type { Time, TimeDto, TimeVariant } from '#lib/events/types.ts'
import { env } from 'cloudflare:workers'
import * as z from 'zod'
import { dbo } from './dbo'

const jsonCodec = <T extends z.core.$ZodType>(schema: T) =>
	z.codec(z.string(), schema, {
		decode: (jsonString, ctx) => {
			try {
				return JSON.parse(jsonString)
			} catch (err: any) {
				ctx.issues.push({
					code: 'invalid_format',
					format: 'json',
					input: jsonString,
					message: err.message,
				})
				return z.NEVER
			}
		},
		encode: value => JSON.stringify(value),
	})

const nullToUndefined = <Out>(schema: z.ZodType<Out, Out>) =>
	z.codec(schema.nullable(), schema.optional(), {
		decode: val => val ?? undefined,
		encode: val => val ?? null,
	})

// temporary fix until DB migration is done
const qz1RoomMapping = {
	'Ganzes Zentrum': 'QZ_1.0',
	'*innen-Raum': 'QZ_1.1',
	'Gelber Raum': 'QZ_1.2',
	'Blauer Raum': 'QZ_1.3',
	Rückzugsraum: 'QZ_1.4',
} as const

export const eventRowSchema = z.object({
	id: z.uuid(),
	state: z.codec(z.int(), z.enum(['draft', 'public', 'archived']), {
		decode: n => (n === 0 ? 'draft' : n === 1 ? 'public' : 'archived'),
		encode: s => (s === 'public' ? 1 : s === 'draft' ? 0 : 2),
	}),

	titleDe: z.string(),
	titleEn: nullToUndefined(z.string()),
	summaryDe: nullToUndefined(z.string()),
	summaryEn: nullToUndefined(z.string()),
	descDe: z.string(),
	descEn: nullToUndefined(z.string()),

	website: nullToUndefined(z.httpUrl()),
	pictureUrl: nullToUndefined(z.httpUrl()),

	orgaName: nullToUndefined(z.string()),
	orgaPhone: nullToUndefined(z.string()),
	orgaEmail: nullToUndefined(z.email()),
	orgaWebsite: nullToUndefined(z.httpUrl()),

	submName: z.string(),
	submEmail: z.email(),
	orgaNotes: nullToUndefined(z.string()),

	rngStart: z.number(),
	rngEnd: z.number(),

	times: z.codec(
		jsonCodec(
			z
				.object({
					start: z.union([
						z.iso.datetime(),
						z.iso.date(),
						z.iso.datetime({ local: true, precision: -1 }),
					]),
					end: z
						.union([z.iso.datetime(), z.iso.date(), z.iso.datetime({ local: true, precision: -1 })])
						.optional(),
				})
				.array(),
		),
		z
			.union([
				z.object({
					variant: z.enum(['time-range', 'day-range']),
					start: z.date(),
					end: z.date(),
				}),
				z.object({
					variant: z.enum(['time', 'day']),
					start: z.date(),
					end: z.undefined().optional(),
				}),
			])
			.array(),
		{
			decode: times => times.map(wire2time),
			encode: times => times.map(time2wire as any),
		},
	),
	place: jsonCodec(
		z.object({
			/** hard-coded values: QZ_1 and QZ_2 */
			name: z.codec(z.string(), z.string(), {
				decode: s => (s === 'Queeres Zentrum Kassel' ? 'QZ_1' : s),
				encode: s => s,
			}),
			room: z.codec(z.string().optional(), z.string().optional(), {
				decode: s => qz1RoomMapping[s as keyof typeof qz1RoomMapping] ?? s,
				encode: s => s,
			}),
			address: z.string().optional(),
			url: z.httpUrl('Die Teilnahme-URL ist ungültig').optional(),
			type: z.enum(['PHYSICAL', 'ONLINE'], { error: 'Ungültiger Typ des Orts' }),
		}),
	),
	tags: jsonCodec(z.string().array()),
	decoration: jsonCodec(
		z.object({
			colors: z.number().array(),
			blendImage: z.string(),
		}),
	),
})

const _submitter = z.object({
	name: eventRowSchema.shape.submName,
	email: eventRowSchema.shape.submEmail,
})

const _organizer = z.object({
	name: eventRowSchema.shape.orgaName,
	phone: eventRowSchema.shape.orgaPhone,
	email: eventRowSchema.shape.orgaEmail,
	website: eventRowSchema.shape.orgaWebsite,
})

export type QuzEventRow = z.output<typeof eventRowSchema>

export type QuzEvent = Omit<
	QuzEventRow,
	'submName' | 'submEmail' | 'orgaName' | 'orgaPhone' | 'orgaEmail' | 'orgaWebsite'
> & {
	submitter: z.output<typeof _submitter>
	organizer: z.output<typeof _organizer>
}

export type LimitedQuzEvent = Omit<
	QuzEventRow,
	'submName' | 'submEmail' | 'orgaName' | 'orgaPhone' | 'orgaEmail' | 'orgaWebsite' | 'orgaNotes'
> & {
	organizer: z.output<typeof _organizer>
}

export type EventState = 'public' | 'draft' | 'archived'

const eventDbo = dbo('events_migration', ['id'], eventRowSchema)

export async function selectQuzEventNumber(state: EventState): Promise<number> {
	const res = await eventDbo
		.select(['count(*)', 'length'])
		.where('state', '=', eventRowSchema.shape.state.encode(state))
		.first(env.DB)
	return res!.length as number
}

interface GetAllEventsOptions {
	start?: number
	limit?: number
}

export async function listQuzEvents(
	options: GetAllEventsOptions,
	state: EventState,
): Promise<(QuzEvent & { allTimes?: Time[] })[]> {
	const res = await eventDbo
		.select()
		.where('state', '=', eventRowSchema.shape.state.encode(state))
		.orderBy('titleDe', 'ASC')
		.limit(options.limit)
		.offset(options.start)
		.all(env.DB)
	return res.results.map(toQuzEvent)
}

export async function listQuzEventsForSubmitter(
	submitterEmail: string,
	state?: EventState,
): Promise<QuzEvent[]> {
	const res = await eventDbo
		.select()
		.where('state', '=', state ? eventRowSchema.shape.state.encode(state) : undefined)
		.where('submEmail', '=', submitterEmail)
		.orderBy('titleDe', 'ASC')
		.all(env.DB)
	return res.results.map(toQuzEvent)
}

export async function selectQuzEvent(id: string, state?: EventState) {
	const res = await eventDbo
		.select()
		.where('id', '=', id)
		.where('state', '=', state ? eventRowSchema.shape.state.encode(state) : undefined)
		.first(env.DB)
	return res ? toQuzEvent(res) : undefined
}

export async function insertQuzEvent(event: QuzEvent): Promise<QuzEvent> {
	const res = await eventDbo.insert(toQuzEventRow(event)).runReturning(env.DB)
	return toQuzEvent(res)
}

export async function updateQuzEvent(event: Partial<QuzEvent> & { id: string }): Promise<QuzEvent> {
	const res = await eventDbo.update(toQuzEventRow(event)).runReturning(env.DB)
	return toQuzEvent(res)
}

export async function deleteQuzEvent(id: string): Promise<void> {
	const res = await eventDbo.delete({ id }).run(env.DB)
	if (!res) throw new Error('no event was deleted')
}

function toQuzEvent<E extends Partial<QuzEventRow> & { id: string }>({
	submName,
	submEmail,
	orgaName,
	orgaPhone,
	orgaEmail,
	orgaWebsite,
	...rest
}: E): E extends QuzEventRow ? QuzEvent : Partial<QuzEvent> & { id: string } {
	return {
		...rest,
		submitter: { name: submName, email: submEmail },
		organizer: { name: orgaName, phone: orgaPhone, email: orgaEmail, website: orgaWebsite },
	} as any
}

function toQuzEventRow<E extends Partial<QuzEvent> & { id: string }>({
	submitter,
	organizer,
	...rest
}: E): E extends QuzEvent ? QuzEventRow : Partial<QuzEventRow> & { id: string } {
	return {
		...rest,
		submName: submitter?.name,
		submEmail: submitter?.email,
		orgaName: organizer?.name,
		orgaPhone: organizer?.phone,
		orgaEmail: organizer?.email,
		orgaWebsite: organizer?.website,
	} as any
}

function wire2time(time: TimeDto): Time {
	const hasStartTime = time.start.includes('T')
	const hasEndTime = time.end?.includes('T') ?? false
	const variant: TimeVariant = hasEndTime
		? 'time-range'
		: hasStartTime
			? 'time'
			: time.end
				? 'day-range'
				: 'day'

	const start = new Date(time.start)
	const end = time.end ? new Date(time.end) : undefined

	return { variant, start, end } as Time
}

function time2wire(time: Time): TimeDto {
	return {
		start: formatDate(time.start, time.variant === 'time' || time.variant === 'time-range'),
		end: time.end ? formatDate(time.end, time.variant === 'time-range') : undefined,
	}
}

function formatDate(date: Date, includeTime: boolean) {
	const str = date.toISOString()
	return includeTime ? str : str.split('T')[0]
}
