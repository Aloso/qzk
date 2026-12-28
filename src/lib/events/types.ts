export interface TimeDto {
	start: string
	end?: string
}

export interface WithSubmitter {
	submitter: Submitter
}

/**
  - day:         Start date
  - time:        Start date + start time
  - day-range:   Start date + start time + end time
  - time-range:  Start date + end date
 */
export type TimeVariant = 'day' | 'day-range' | 'time' | 'time-range'

export type Time =
	| { variant: 'day' | 'time'; start: Date; end?: undefined }
	| { variant: 'day-range' | 'time-range'; start: Date; end: Date }

export interface Submitter {
	name: string
	email: string
}
