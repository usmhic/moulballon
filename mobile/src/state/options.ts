import type { Format, Position, SkillLevel } from '#lib/api/types.js';
import { cityName } from '#lib/format.js';
import { useApp } from './app-state';
import type { GameSkillLevel } from '@/domain/game-draft';
import type { Surface } from '@/domain/venue-draft';

export const FORMATS: readonly Format[] = ['5v5', '6v6', '7v7', '8v8', '11v11'];
export const LEVELS: readonly SkillLevel[] = [
  'beginner',
  'intermediate',
  'advanced',
  'competitive',
];
const GAME_LEVELS: readonly GameSkillLevel[] = ['any', ...LEVELS];
export const MINUTES = [60, 90, 120] as const;
const SURFACES: readonly Surface[] = ['artificial_turf', 'natural_grass', 'indoor', 'futsal_court'];

/** The choices of menus, in the player's language. */
export function useOptions() {
  const { t, locale, cities } = useApp();
  return {
    cities: cities
      .filter((city) => city.active)
      .map((city) => ({ value: city.id, label: cityName(city, locale) }))
      .sort((a, b) => a.label.localeCompare(b.label, locale)),
    formats: FORMATS.map((value) => ({ value, label: value as string })),
    surfaces: SURFACES.map((value) => ({ value, label: t(`surface.${value}`) })),
    levels: LEVELS.map((value) => ({ value, label: t(`skill.${value}`) })),
    gameLevels: GAME_LEVELS.map((value) => ({ value, label: t(`skill.${value}`) })),
  };
}

export const POSITIONS: readonly Position[] = ['goalkeeper', 'defender', 'midfielder', 'forward'];
export const FEET = ['left', 'right', 'both'] as const;
