// Players, venue owners and admins share one website. This says which part each of them works in.
import type { IconName } from './components/Icon.svelte';
import type { User } from './api/types.js';
import type { MessageKey } from './i18n/translate.js';

export interface Workspace {
  href: '/owner' | '/admin';
  label: MessageKey;
  icon: IconName;
}

const workspaces: Record<User['role'], Workspace | null> = {
  player: null,
  owner: { href: '/owner', label: 'nav.owner', icon: 'building' },
  admin: { href: '/admin', label: 'admin.title', icon: 'shield' },
};

/** Where someone does their work, or null for players, who have the whole site. */
export const workspaceOf = (role: User['role']): Workspace | null => workspaces[role];

/** The first page to show someone who just signed in. */
export const homeOf = (role: User['role']): string => workspaces[role]?.href ?? '/me';
