/** The tokens of docs/design.md: pitch green, the orange of a training bib, neutrals tinted green. */
export const light = {
  /** The page, and what sits on it. */
  ground: '#f5f9f6',
  soft: '#e8f0ea',
  surface: '#ffffff',
  line: '#dee5df',
  ink: '#15211a',
  muted: '#5a675f',
  /** Green as text, icons and selected tabs. */
  pitch: '#0f7648',
  /** Green as a fill, always under white text. */
  pitchFill: '#0f7648',
  pitchSoft: '#edfbef',
  /** Players who are in, on the spots bar. */
  taken: '#159155',
  /** Orange text. */
  bib: '#b03e06',
  /** Full games, waiting lists and payments that wait. */
  warning: '#92400e',
  warningSoft: '#fffbeb',
  danger: '#b91c1c',
  dangerSoft: '#fef2f2',
} as const;

export type Colors = Record<keyof typeof light, `#${string}`>;

/** The pitch under floodlights: the same hues, lifted so text stays readable. */
export const dark: Colors = {
  ground: '#0c1510',
  soft: '#1f2e25',
  surface: '#15211a',
  line: '#2b3a31',
  ink: '#edf5ef',
  muted: '#a3b3a8',
  pitch: '#86e19d',
  pitchFill: '#0f7648',
  pitchSoft: '#0d3322',
  taken: '#1baf60',
  bib: '#ff9a61',
  warning: '#fcd34d',
  warningSoft: '#3a2c0c',
  danger: '#fca5a5',
  dangerSoft: '#431b1b',
};

/** The same day and night. */
export const brand = {
  white: '#ffffff',
  /** The free spot. Text on it is always `night`. */
  bib: '#ff7a2f',
  sun: '#fbbf24',
  night: '#022c1c',
  /** The tile of the logo. */
  tile: '#095c39',
  /** The two ends of a pitch without a photo. */
  grass: ['#159155', '#05482d'] as const,
};
