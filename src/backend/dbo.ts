import type { D1Database, D1Result } from '@cloudflare/workers-types'
import * as z from 'zod'

export function dbo<
	Schema extends z.ZodType,
	PK extends keyof z.input<Schema> & keyof z.output<Schema> & string,
>(
	table: string,
	primaryKey: PK[],
	schema: Schema,
	...args: z.output<Schema> extends z.input<Schema> ? [Serialize<Schema>] | [] : [Serialize<Schema>]
): Dbo<Schema, PK> {
	return new Dbo(table, primaryKey, schema, args[0] ?? (o => o as Partial<z.input<Schema>>))
}

type Serialize<Schema extends z.ZodType> = (
	output: Partial<z.output<Schema>>,
) => Partial<z.input<Schema>>

type D1Value = string | number | boolean | null | ArrayBuffer

class Dbo<
	Schema extends z.ZodType,
	PK extends keyof z.input<Schema> & keyof z.output<Schema> & string,
> {
	public constructor(
		private readonly table: string,
		private readonly primaryKey: PK[],
		private readonly schema: Schema,
		private readonly serialize: Serialize<Schema>,
	) {}

	public select<const Fields extends Field<Schema>[]>(...fields: Fields): Query<Schema, Fields> {
		return new Query(this.table, this.schema, fields)
	}

	public update(fields: Partial<z.output<Schema>> & Pick<z.input<Schema>, PK>): Update<Schema> {
		return new Update(this.table, this.primaryKey, this.schema, this.serialize, fields)
	}

	public insert(fields: z.output<Schema>): Insert<Schema> {
		return new Insert(this.table, this.schema, this.serialize, fields)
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

type ValidFieldName<Fields extends readonly unknown[], Schema extends z.ZodType> = Fields extends {
	[0]: unknown
}
	? ExtractFieldName<Fields[number]>
	: keyof z.input<Schema> & string

type Field<Schema extends z.ZodType> = (keyof z.input<Schema> & string) | readonly [string, string]

type QueryResult<Schema extends z.ZodType, Fields extends readonly Field<Schema>[]> = Pick<
	z.output<Schema>,
	keyof z.output<Schema> & ValidFieldName<Fields, Schema>
> &
	Record<Exclude<ValidFieldName<Fields, Schema>, keyof z.output<Schema>>, unknown>

type RawQueryResult<Schema extends z.ZodType, Fields extends readonly Field<Schema>[]> = Pick<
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

class Query<Schema extends z.ZodType, const Fields extends readonly Field<Schema>[]> {
	private whereClauses: WhereClause[] = []
	private orderBys: OrderBy[] = []
	private groupBys: string[] = []
	private limit_: number | undefined = undefined
	private offset_: number | undefined = undefined
	private partial: z.ZodType

	public constructor(
		private readonly table: string,
		private readonly schema: Schema,
		private readonly fields: Fields,
	) {
		this.partial = z.deepPartial(this.schema)
	}

	public where<F extends keyof z.input<Schema> & string>(
		field: F,
		op: ListOp,
		value: NonNullable<z.input<Schema>[F]>[],
	): this
	public where<F extends keyof z.input<Schema> & string>(
		field: F,
		op: Exclude<WhereOp, ListOp>,
		value: z.input<Schema>[F],
	): this
	public where<F extends keyof z.input<Schema>>(
		field: F & string,
		op: WhereOp,
		value: z.input<Schema>[F],
	) {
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

	public limit(limit: number) {
		this.limit_ = limit
		return this
	}

	public offset(offset: number) {
		this.offset_ = offset
		return this
	}

	public build(db: D1Database) {
		const params: (string | number | null | ArrayBuffer)[] = []
		const cols = this.fields.length
			? this.fields.flatMap(c => (typeof c === 'string' ? [quote(c)] : `${c[0]} AS ${quote(c[1])}`))
			: ['*']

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

	public async first(db: D1Database): Promise<QueryResult<Schema, Fields> | null> {
		const row = await this.build(db).first()
		return row ? this.parseRaw(row as any) : null
	}

	public async firstRaw(db: D1Database): Promise<RawQueryResult<Schema, Fields> | null> {
		return this.build(db).first()
	}

	public async all(db: D1Database): Promise<D1Result<QueryResult<Schema, Fields>>> {
		const response = await this.build(db).all()
		return {
			...response,
			results: response.results.map(row => this.parseRaw(row as any)),
		}
	}

	public async allRaw(db: D1Database): Promise<D1Result<RawQueryResult<Schema, Fields>>> {
		return this.build(db).all()
	}

	public parseRaw(row: RawQueryResult<Schema, Fields>): QueryResult<Schema, Fields> {
		const parsed = this.partial.parse(row) as Record<string, unknown>
		for (const f of this.fields) {
			if (typeof f !== 'string') parsed[f[1]] = row[f[1] as keyof RawQueryResult<Schema, Fields>]
		}
		return parsed as QueryResult<Schema, Fields>
	}
}

class Update<Schema extends z.ZodType> {
	public constructor(
		private readonly table: string,
		private readonly primaryKey: (keyof z.input<Schema> & keyof z.output<Schema> & string)[],
		private readonly schema: Schema,
		private readonly serialize: Serialize<Schema>,
		private readonly fields: Partial<z.output<Schema>>,
	) {}

	public build(db: D1Database, returning: boolean) {
		const fields = this.serialize(this.fields)

		const where = this.primaryKey.map(k => [k, fields[k]] as const)
		for (const k of this.primaryKey) delete fields[k]
		const set = Object.entries(fields).filter(([, v]) => v !== undefined)

		const params = [...set, ...where].map(([, v]) => toD1(v as D1Value))

		let sql = `UPDATE ${quote(this.table)} SET ${set
			.map(([k]) => `${quote(k)} = ?`)
			.join(', ')}\nWHERE ${where.map(([k]) => `${quote(k)} = ?`).join(' AND ')}`
		if (returning) sql += ' RETURNING *'

		return db.prepare(sql).bind(...params)
	}

	public async run(db: D1Database) {
		const response = await this.build(db, false).run()
		if (response.error) {
			throw new Error(response.error)
		}
		return response.meta.changes > 0
	}

	public async run_returning(db: D1Database): Promise<z.output<Schema>> {
		const response = await this.build(db, true).run()
		if (response.error || !response.results[0]) {
			throw new Error(response.error ?? 'nothing was updated')
		}
		return this.schema.parse(response.results[0])
	}
}

class Insert<Schema extends z.ZodType> {
	public constructor(
		private readonly table: string,
		private readonly schema: Schema,
		private readonly serialize: Serialize<Schema>,
		private readonly fields: z.output<Schema>,
	) {}

	public build(db: D1Database, returning: boolean) {
		const entries = Object.entries(this.serialize(this.fields)).filter(([, v]) => v !== undefined)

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
		if (response.error) {
			throw new Error(response.error)
		}
		return response.meta.changes > 0
	}

	public async run_returning(db: D1Database): Promise<z.output<Schema>> {
		const response = await this.build(db, true).run()
		if (response.error || !response.results[0]) {
			throw new Error(response.error ?? 'nothing was inserted')
		}
		return this.schema.parse(response.results[0])
	}
}

class Delete<
	Schema extends z.ZodType,
	PK extends keyof z.input<Schema> & keyof z.output<Schema> & string,
> {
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
		if (response.error) {
			throw new Error(response.error)
		}
		return response.meta.changes > 0
	}
}

const quote = (name: string) => `\`${name}\``

const toD1 = (v: D1Value | undefined): string | number | null | ArrayBuffer =>
	v === undefined || v === null ? null : typeof v === 'boolean' ? Number(v) : v

export type { Dbo, Delete, Insert, Query, Update }
