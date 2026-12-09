import type { WithSubmitter } from '#lib/events/types.ts'
import { error } from '@sveltejs/kit'
import * as z from 'zod'
import type { QuzEvent } from './event'
import type { User } from './user'

type IEvent = Pick<QuzEvent, 'state' | 'orgaNotes'> & Partial<WithSubmitter>

export type Role = 'webmaster' | 'userManager' | 'coordinator' | 'groupLead'

export const roleSchema = z.enum(['webmaster', 'userManager', 'coordinator', 'groupLead'])

/** someone who can not be managed by user managers */
function isWebmaster(u: User): boolean {
	return u.roles.includes('webmaster')
}

/** someone who can manage users (except for webmasters) */
function isUserManager(u: User): boolean {
	return u.roles.includes('userManager')
}

/** someone who can see, update and delete all events, even after they were published */
function isCoordinator(u: User): boolean {
	return u.roles.includes('coordinator')
}

/** someone who can update and delete their own events, even after they were published */
function isGroupLead(u: User): boolean {
	return u.roles.includes('groupLead')
}

// Wide-scale permissions

export function canSeeAllEvents(u?: User): boolean {
	return !!u && isCoordinator(u)
}

export function canManageUsers(u?: User): u is User {
	return !!u && isUserManager(u)
}

// Fine-grained permissions

/** This should only apply to lists of events; if an unauthorized user knows the UUID of the event, they can see it. */
export function canSeeEvent(u: User | undefined, e: IEvent): boolean {
	if (e.state === 'public') return true
	if (!u) return false
	return e.submitter?.email === u.email || isCoordinator(u)
}

export function canEditEvent(u: User | undefined, e: IEvent): boolean {
	if (!u) return e.state === 'draft'
	if (isCoordinator(u)) return true
	return isGroupLead(u) && e.submitter?.email === u.email
}

export function canEditEventState(u: User | undefined, e: IEvent): u is User {
	if (!u) return false
	return isCoordinator(u) || (isGroupLead(u) && e.submitter?.email === u.email)
}

export function canDeleteEvent(u: User | undefined, e: IEvent): u is User {
	return e.state === 'draft' || (!!u && isCoordinator(u))
}

export function canManageEventInternals(u: User, e: IEvent): boolean {
	return isCoordinator(u) || (isGroupLead(u) && e.submitter?.email === u.email)
}

export function canSeeUser(actor: User, target: User): boolean {
	return isUserManager(actor) || actor.id === target.id
}

export function canEditProfile(actor: User | undefined, target: User): actor is User {
	if (!actor) return false
	if (isWebmaster(actor)) return true
	if (isUserManager(actor)) return !isWebmaster(target)
	return actor.id === target.id
}

export function canDeleteUser(actor: User, target: User): boolean {
	if (isWebmaster(actor)) return true
	return isUserManager(actor) && !isWebmaster(target)
}

export function canEditRole(actor: User, role: Role): boolean {
	return isUserManager(actor) && (role !== 'webmaster' || isWebmaster(actor))
}

export function canSeeFeedback(u?: User): boolean {
	return !!u && isUserManager(u)
}

export function unauthorized(): never {
	error(401, 'Keine Berechtigung')
}

export function limitEventForUser<E extends IEvent>(
	user: User | undefined,
	event: E,
): Omit<E, 'submitter' | 'orgaNotes'> {
	if (user && canManageEventInternals(user, event)) return event
	const { submitter: _s, orgaNotes: _o, ...remaining } = event
	return remaining
}
