// Friendly aliases for the generated OpenAPI types (see `pnpm api:types`).
import type { components } from './schema.js';

type S = components['schemas'];

export type User = S['User'];
export type Player = S['Player'];
export type PlayerProfile = S['PlayerProfile'];
export type Connection = S['Connection'];
export type City = S['City'];
export type Meta = S['Meta'];
export type Venue = S['Venue'];
export type VenueDetail = S['VenueDetail'];
export type Pitch = S['Pitch'];
export type Photo = S['Photo'];
export type OpeningHours = S['OpeningHours'];
export type Closure = S['Closure'];
export type Slot = S['Slot'];
export type Availability = S['Availability'];
export type Booking = S['Booking'];
export type Game = S['Game'];
export type GameDetail = S['GameDetail'];
export type Participant = S['Participant'];
export type Group = S['Group'];
export type GroupMember = S['GroupMember'];
export type GroupInvitation = S['GroupInvitation'];
export type Schedule = S['Schedule'];
export type Notification = S['Notification'];
export type OwnerSummary = S['OwnerSummary'];
export type AdminStats = S['AdminStats'];
export type AdminOverview = S['AdminOverview'];
export type AdminDay = AdminOverview['days'][number];
export type AdminUser = S['AdminUser'];
export type AdminAction = S['AdminAction'];
export type Session = S['Session'];
export type ApiError = S['ErrorBody']['error'];
export type Format = S['Format'];
export type SkillLevel = S['SkillLevel'];
export type Position = S['Position'];
