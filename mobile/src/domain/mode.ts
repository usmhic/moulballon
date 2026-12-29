import type { User } from '#lib/api/types.js';

/** What someone uses the app for. Owners can do both; the admin panel is only on the website. */
export type Mode = 'play' | 'own';

/** The first screen: the tabs of players, those of venue owners, or the question which of the two. */
export type Home = 'welcome' | '(tabs)' | 'owner/(tabs)';

export const modeFor = (role: User['role']): Mode => (role === 'owner' ? 'own' : 'play');

export function homeFor(mode: Mode | null, role: User['role'] | undefined): Home {
  if (!mode) return 'welcome';
  return mode === 'own' && role === 'owner' ? 'owner/(tabs)' : '(tabs)';
}
