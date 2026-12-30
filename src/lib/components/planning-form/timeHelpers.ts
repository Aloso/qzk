import type { FormTime } from '#lib/events/eventFormValues.ts'

export type Repetition = 'W1' | 'W2' | 'W3' | 'W4' | 'M' | '-M'
export type StartedTime = FormTime & { start: Date }

export function addDays(date: Date, days: number): Date {
	const result = new Date(date)
	result.setDate(result.getDate() + days)
	return result
}

// With 'day-range' we start after the last date
export function baseDate(time: StartedTime): Date {
	return time.variant === 'day-range' ? (time.end ?? time.start) : time.start
}

function addUTCDays(date: Date, days: number): Date {
	const result = new Date(date)
	result.setUTCDate(result.getUTCDate() + days)
	return result
}

export function shiftTime(time: StartedTime, days: number): StartedTime {
	const dateOnly = time.variant === 'day' || time.variant === 'day-range'
	const add = dateOnly ? addUTCDays : addDays

	return {
		variant: time.variant === 'day-range' ? 'day' : time.variant,
		start: add(baseDate(time), days),
		end: time.variant === 'time-range' && time.end ? addDays(time.end, days) : undefined,
	}
}

export function seriesDates(start: Date, repetition: Repetition, until: Date): Date[] {
	const limit = new Date(until)
	limit.setHours(23, 59, 59, 999) // inclusive
	const dates: Date[] = []

	if (repetition !== 'M' && repetition !== '-M') {
		const step = 7 * Number(repetition.slice(1))
		for (let days = step; addDays(start, days) <= limit; days += step) {
			dates.push(addDays(start, days))
		}
		return dates
	}

	const weekday = start.getDay()
	const nth = Math.ceil(start.getDate() / 7)

	for (let i = 0; ; i++) {
		const date = new Date(start)
		date.setDate(1) // before setMonth, otherwise the 31st overflows
		date.setMonth(date.getMonth() + i)
		if (date > limit) break

		const month = date.getMonth()
		if (repetition === 'M') {
			const offset = (weekday - date.getDay() + 7) % 7
			date.setDate(1 + offset + (nth - 1) * 7)
			if (date.getMonth() !== month) continue // no 5th weekday
		} else {
			date.setMonth(month + 1, 0) // last day of the month
			date.setDate(date.getDate() - ((date.getDay() - weekday + 7) % 7))
		}

		if (date > start && date <= limit) dates.push(date)
	}
	return dates
}

export function withTimeOf(date: Date, source: Date): Date {
	const result = new Date(date)
	result.setHours(source.getHours(), source.getMinutes(), 0, 0)
	return result
}
