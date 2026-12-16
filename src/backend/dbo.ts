/* eslint-disable @typescript-eslint/no-empty-object-type */
import type { D1Database, D1Result } from '@cloudflare/workers-types'
import * as z from 'zod'

export function dbo<
	Schema extends z.ZodObject,
	PK extends keyof z.input<Schema> & keyof z.output<Schema> & string,
>(table: string, primaryKey: PK[], schema: Schema & Reversible<Schema>): Dbo<Schema, PK> {
	return new Dbo(table, primaryKey, schema)
}

type HasTransform<S> = S extends z.ZodTransform
	? true
	: S extends z.ZodPipe<infer A, infer B>
		? HasTransform<A> | HasTransform<B>
		: S extends z.ZodObject<infer Shape>
			? { [K in keyof Shape]: HasTransform<Shape[K]> }[keyof Shape]
			: S extends z.ZodOptional<infer T>
				? HasTransform<T>
				: S extends z.ZodNullable<infer T>
					? HasTransform<T>
					: S extends z.ZodArray<infer T>
						? HasTransform<T>
						: never

type Cols<S extends z.ZodObject> = keyof z.input<S> & keyof z.output<S> & string

type Mapping<Holder extends z.ZodObject, Referenced extends z.ZodObject> = Partial<
	Record<Cols<Holder>, Cols<Referenced>>
>

type Pairs = readonly (readonly [string, string])[]

type Reversible<S> = [HasTransform<S>] extends [never] ? unknown : never

type D1Value = string | number | boolean | null | ArrayBuffer

class Dbo<Schema extends z.ZodObject, PK extends Cols<Schema>> {
	public constructor(
		private readonly table: string,
		private readonly primaryKey: PK[],
		private readonly schema: Schema,
	) {}

	public get meta() {
		return { table: this.table, primaryKey: this.primaryKey, schema: this.schema }
	}

	public select<const Fields extends Field<Schema>[]>(...fields: Fields): Query<Schema, Fields> {
		return new Query(this.table, this.schema, fields)
	}

	public update(fields: Partial<z.output<Schema>> & Pick<z.output<Schema>, PK>): Update<Schema> {
		return new Update(this.table, this.primaryKey, this.schema, fields)
	}

	public insert(fields: z.output<Schema>): Insert<Schema> {
		return new Insert(this.table, this.schema, fields)
	}

	public delete(key: Pick<z.input<Schema>, PK>): Delete<Schema, PK> {
		return new Delete(this.table, this.primaryKey, key)
	}
}

type ExtractFieldName<F> = F extends readonly [string, infer Alias extends string]
	? Alias
	: F extends string
		? F
		: never

type ValidFieldName<
	Fields extends readonly unknown[],
	Schema extends z.ZodObject,
> = Fields extends {
	[0]: unknown
}
	? ExtractFieldName<Fields[number]>
	: keyof z.input<Schema> & string

type Field<Schema extends z.ZodObject> =
	(keyof z.input<Schema> & string) | readonly [string, string]

type QueryResult<Schema extends z.ZodObject, Fields extends readonly Field<Schema>[]> = Pick<
	z.output<Schema>,
	keyof z.output<Schema> & ValidFieldName<Fields, Schema>
> &
	Record<Exclude<ValidFieldName<Fields, Schema>, keyof z.output<Schema>>, unknown>

type RawQueryResult<Schema extends z.ZodObject, Fields extends readonly Field<Schema>[]> = Pick<
	z.input<Schema>,
	keyof z.input<Schema> & ValidFieldName<Fields, Schema>
> &
	Record<Exclude<ValidFieldName<Fields, Schema>, keyof z.output<Schema>>, unknown>

type WhereOp =
	| '='
	| '=='
	| '!='
	| '<>'
	| '<'
	| '>'
	| '<='
	| '>='
	| 'IN'
	| 'NOT IN'
	| 'IS'
	| 'IS NOT'
	| 'LIKE'
	| 'NOT LIKE'
	| 'GLOB'
	| 'NOT GLOB'
	| 'MATCH'
	| 'NOT MATCH'

type ListOp = 'IN' | 'NOT IN'

interface WhereClause {
	field: string
	op: string
	value: any
}

interface OrderBy {
	field: string
	op: string
}

interface IncludeOne {
	kind: 'one'
	name: string
	table: string // Target table
	schema: z.ZodObject // Target schema, reduced to `fields`
	fields: readonly string[]
	on: Pairs // [FK on main table, PK on target]
}

interface IncludeMany {
	kind: 'many'
	name: string
	through: string // Joining table
	table: string // Target table
	schema: z.ZodObject
	fields: readonly string[]
	on: Pairs // [FK on joining table, PK on main table]
	via: Pairs // [FK on joining table, PK on target]
}

type Include = IncludeOne | IncludeMany

class Query<
	Schema extends z.ZodObject,
	const Fields extends readonly Field<Schema>[],
	Extra extends object = {},
> {
	private whereClauses: WhereClause[] = []
	private orderBys: OrderBy[] = []
	private groupBys: string[] = []
	private limit_: number | undefined = undefined
	private offset_: number | undefined = undefined
	private includes: Include[] = []
	private schema: z.ZodObject

	public constructor(
		private readonly table: string,
		schema: Schema,
		private readonly fields: Fields,
	) {
		this.schema = schema.partial()
	}

	/** 0..1:N - FK on main table */
	public withOne<
		const N extends string,
		TS extends z.ZodObject,
		const F extends readonly Cols<TS>[],
	>(
		name: N,
		target: Dbo<TS, any>,
		on: Mapping<Schema, TS>,
		fields: F,
	): Query<Schema, Fields, Extra & { [K in N]: Pick<z.output<TS>, F[number]> | null }> {
		const { table, schema } = target.meta
		this.addInclude({
			kind: 'one',
			name,
			table,
			schema: pickFields(schema, fields),
			fields,
			on: pairs(on as Record<string, string>, `withOne(${name})`),
		})
		return this as any // Builder mutiert, nur der Typ ändert sich
	}

	// M:N - using an intermediate table containing the FKs
	public withMany<
		const N extends string,
		LS extends z.ZodObject,
		TS extends z.ZodObject,
		const F extends readonly Cols<TS>[],
	>(
		name: N,
		rel: {
			through: Dbo<LS, any>
			on: Mapping<LS, Schema>
			to: Dbo<TS, any>
			via: Mapping<LS, TS>
		},
		fields: F,
	): Query<Schema, Fields, Extra & { [K in N]: Pick<z.output<TS>, F[number]>[] }> {
		const target = rel.to.meta
		this.addInclude({
			kind: 'many',
			name,
			through: rel.through.meta.table,
			table: target.table,
			schema: pickFields(target.schema, fields),
			fields,
			on: pairs(rel.on as Record<string, string>, `withMany(${name}).on`),
			via: pairs(rel.via as Record<string, string>, `withMany(${name}).via`),
		})
		return this as any
	}

	private addInclude(inc: Include) {
		if (inc.name in this.schema.shape) {
			throw new Error(`include name "${inc.name}" collides with a column of ${this.table}`)
		}
		this.includes.push(inc)
	}

	public where<F extends keyof z.input<Schema> & string>(
		field: F,
		op: ListOp,
		value: NonNullable<z.input<Schema>[F]>[],
	): this
	public where<F extends keyof z.input<Schema> & string>(
		field: F,
		op: Exclude<WhereOp, ListOp>,
		value: z.input<Schema>[F] | undefined,
	): this
	public where<F extends keyof z.input<Schema>>(field: F & string, op: WhereOp, value: unknown) {
		this.whereClauses.push({ field, op, value })
		return this
	}

	public orderBy<F extends ValidFieldName<Fields, Schema>>(field: F, op: 'ASC' | 'DESC') {
		this.orderBys.push({ field, op })
		return this
	}

	public groupBy<F extends ValidFieldName<Fields, Schema>>(...fields: F[]) {
		this.groupBys.push(...fields)
		return this
	}

	public limit(limit?: number) {
		if (limit !== undefined) this.limit_ = limit
		return this
	}

	public offset(offset?: number) {
		if (offset !== undefined) this.offset_ = offset
		return this
	}

	public build(db: D1Database) {
		const params: (string | number | null | ArrayBuffer)[] = []
		const cols = [
			...(this.fields.length
				? this.fields.flatMap(c =>
						typeof c === 'string' ? [quote(c)] : `${c[0]} AS ${quote(c[1])}`,
					)
				: ['*']),
			...this.includes.map(inc => `${includeSql(inc, this.table)} AS ${quote(inc.name)}`),
		]

		const conds: string[] = []
		for (const { field, op, value } of this.whereClauses) {
			if (value === undefined) continue
			const c = quote(field)

			if (Array.isArray(value)) {
				conds.push(`${c} ${op} (${value.map(() => '?').join(', ')})`)
				params.push(...value.map(toD1))
			} else {
				conds.push(`${c} ${op} ?`)
				params.push(toD1(value as D1Value))
			}
		}

		let sql = `SELECT ${cols.join(', ')} FROM ${quote(this.table)}`
		if (conds.length) sql += `\nWHERE ${conds.join(' AND ')}`
		if (this.groupBys.length) sql += `\nGROUP BY ${this.groupBys.map(quote).join(', ')}`
		if (this.orderBys.length) {
			sql += `\nORDER BY ${this.orderBys
				.map(({ field, op }) => `${quote(field)} ${op}`)
				.join(', ')}`
		}
		if (this.limit_ !== undefined || this.offset_ !== undefined) {
			sql += '\nLIMIT ?'
			params.push(this.limit_ === undefined ? -1 : this.limit_)
			if (this.offset_) {
				sql += ' OFFSET ?'
				params.push(this.offset_)
			}
		}

		return db.prepare(sql).bind(...params)
	}

	public async first(db: D1Database): Promise<(QueryResult<Schema, Fields> & Extra) | null> {
		const row = await this.build(db).first()
		return row ? this.parseRaw(row as any) : null
	}

	public async firstRaw(db: D1Database): Promise<(RawQueryResult<Schema, Fields> & Extra) | null> {
		return this.build(db).first()
	}

	public async all(db: D1Database): Promise<D1Result<QueryResult<Schema, Fields>>> {
		const response = await this.build(db).run()
		return {
			...response,
			results: response.results.map(row => this.parseRaw(row as any)),
		}
	}

	public async allRaw(db: D1Database): Promise<D1Result<RawQueryResult<Schema, Fields>>> {
		return this.build(db).run()
	}

	public parseRaw(row: RawQueryResult<Schema, Fields>): QueryResult<Schema, Fields> & Extra {
		let parsed: Record<string, unknown>
		try {
			parsed = this.schema.parse(row)
		} catch (e) {
			console.error(e)
			throw e
		}
		for (const f of this.fields) {
			if (typeof f !== 'string') parsed[f[1]] = row[f[1] as keyof RawQueryResult<Schema, Fields>]
		}
		for (const inc of this.includes) {
			parsed[inc.name] = parseInclude(inc, (row as Record<string, unknown>)[inc.name])
		}
		return parsed as QueryResult<Schema, Fields> & Extra
	}
}

class Update<Schema extends z.ZodObject> {
	private readonly schema: z.ZodObject

	public constructor(
		private readonly table: string,
		private readonly primaryKey: Cols<Schema>[],
		schema: Schema,
		private readonly fields: Partial<z.output<Schema>>,
	) {
		this.schema = schema.partial()
	}

	public build(db: D1Database, returning: boolean) {
		const fields = this.schema.encode(this.fields as any) as z.input<Schema> & {}

		const where = this.primaryKey.map(k => [k, fields[k]] as const)
		for (const k of this.primaryKey) delete fields[k]
		const set = Object.entries(fields).filter(([, v]) => v !== undefined)
		if (set.length === 0) throw new Error('update with no changing fields')

		const params = [...set, ...where].map(([, v]) => toD1(v as D1Value))

		let sql = `UPDATE ${quote(this.table)} SET ${set
			.map(([k]) => `${quote(k)} = ?`)
			.join(', ')}\nWHERE ${where.map(([k]) => `${quote(k)} = ?`).join(' AND ')}`
		if (returning) sql += ' RETURNING *'

		return db.prepare(sql).bind(...params)
	}

	public async run(db: D1Database) {
		const response = await this.build(db, false).run()
		return response.meta.changes > 0
	}

	public async runReturning(db: D1Database): Promise<z.output<Schema>> {
		const response = await this.build(db, true).run()
		if (response.meta.changes === 0) {
			throw new Error('nothing was updated')
		}
		return this.schema.parse(response.results[0]) as any
	}
}

class Insert<Schema extends z.ZodObject> {
	private readonly schema: z.ZodObject

	public constructor(
		private readonly table: string,
		schema: Schema,
		private readonly fields: z.output<Schema>,
	) {
		this.schema = schema.partial()
	}

	public build(db: D1Database, returning: boolean) {
		const fields = this.schema.encode(this.fields as any) as z.input<Schema> & {}
		const entries = Object.entries(fields).filter(([, v]) => v !== undefined)

		let sql =
			entries.length === 0
				? `INSERT INTO ${quote(this.table)} DEFAULT VALUES`
				: `INSERT INTO ${quote(this.table)} (${entries.map(([k]) => quote(k)).join(', ')})\n` +
					`VALUES (${entries.map(() => '?').join(', ')})`
		if (returning) sql += '\nRETURNING *'

		return db.prepare(sql).bind(...entries.map(([, v]) => toD1(v as D1Value)))
	}

	public async run(db: D1Database) {
		const response = await this.build(db, false).run()
		return response.meta.changes > 0
	}

	public async runReturning(db: D1Database): Promise<z.output<Schema>> {
		const response = await this.build(db, true).run()
		if (response.meta.changes === 0) {
			throw new Error('nothing was inserted')
		}
		return this.schema.parse(response.results[0]) as any
	}
}

class Delete<Schema extends z.ZodObject, PK extends Cols<Schema>> {
	public constructor(
		private readonly table: string,
		private readonly primaryKey: PK[],
		private readonly key: Pick<z.input<Schema>, PK>,
	) {}

	public build(db: D1Database) {
		const values = this.primaryKey.map(k => this.key[k] as D1Value | undefined)

		const sql =
			`DELETE FROM ${quote(this.table)}\n` +
			`WHERE ${this.primaryKey.map(k => `${quote(k)} = ?`).join(' AND ')}`
		return db.prepare(sql).bind(...values.map(toD1))
	}

	public async run(db: D1Database) {
		const response = await this.build(db).run()
		if (response.meta.changes === 0) {
			throw new Error('nothing was deleted')
		}
		return response.meta.changes > 0
	}
}

const quote = (name: string) => `\`${name}\``

const lit = (s: string) => `'${s.replaceAll("'", "''")}'`

const ref = (alias: string, column: string) => `${quote(alias)}.${quote(column)}`

function jsonObject(alias: string, fields: readonly string[]) {
	return `json_object(${fields.map(f => `${lit(f)}, ${ref(alias, f)}`).join(', ')})`
}

function includeSql(inc: Include, outerTable: string): string {
	const obj = jsonObject('__t', inc.fields)

	if (inc.kind === 'one') {
		const cond = inc.on
			.map(([fk, pk]) => `${ref('__t', pk)} = ${ref(outerTable, fk)}`)
			.join(' AND ')
		return `(SELECT ${obj} FROM ${quote(inc.table)} AS ${quote('__t')} WHERE ${cond} LIMIT 1)`
	}

	const toOuter = inc.on
		.map(([fk, pk]) => `${ref('__l', fk)} = ${ref(outerTable, pk)}`)
		.join(' AND ')
	const toTarget = inc.via.map(([fk, pk]) => `${ref('__t', pk)} = ${ref('__l', fk)}`).join(' AND ')
	return (
		`(SELECT json_group_array(${obj}) FROM ${quote(inc.through)} AS ${quote('__l')} ` +
		`JOIN ${quote(inc.table)} AS ${quote('__t')} ON ${toTarget} WHERE ${toOuter})`
	)
}

function parseInclude(inc: Include, raw: unknown): unknown {
	const value = typeof raw === 'string' ? JSON.parse(raw) : raw
	if (inc.kind === 'one') return value == null ? null : inc.schema.parse(value)
	return ((value as unknown[] | null) ?? []).map(v => inc.schema.parse(v))
}

function pairs(mapping: Record<string, string | undefined>, what: string): Pairs {
	const result = Object.entries(mapping).filter((e): e is [string, string] => e[1] !== undefined)
	if (result.length === 0) throw new Error(`${what}: empty column mapping`)
	return result
}

function pickFields(schema: z.ZodObject, fields: readonly string[]): z.ZodObject {
	return schema.pick(Object.fromEntries(fields.map(f => [f, true])) as any)
}

const toD1 = (v: D1Value | undefined): string | number | null | ArrayBuffer =>
	v === undefined || v === null ? null : typeof v === 'boolean' ? Number(v) : v

export type { Dbo, Delete, Insert, Query, Update }
