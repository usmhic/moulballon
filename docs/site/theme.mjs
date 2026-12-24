// Moul Ballon's own pictures: the ball that assembles itself, and the team you complete.
const panels = [
  'M62.07 25.33A30.8 30.8 0 0 1 52.41 55.07Q44.71 46.75 42.96 35.56Q50.96 27.54 62.07 25.33Z',
  'M47.63 58.54A30.8 30.8 0 0 1 16.37 58.54Q21.9 48.65 32 43.52Q42.1 48.65 47.63 58.54Z',
  'M11.59 55.07A30.8 30.8 0 0 1 1.93 25.33Q13.04 27.54 21.04 35.56Q19.29 46.75 11.59 55.07Z',
  'M3.75 19.72A30.8 30.8 0 0 1 29.05 1.34Q30.39 12.59 25.23 22.68Q14.04 24.47 3.75 19.72Z',
  'M34.95 1.34A30.8 30.8 0 0 1 60.25 19.72Q49.96 24.47 38.77 22.68Q33.61 12.59 34.95 1.34Z',
];

export const hero = () =>
  `<div class="ball" aria-hidden="true"><svg viewBox="0 0 64 64">${panels.map((d, i) => `<path d="${d}" style="--i:${i}"${i === 4 ? ' class="free"' : ''}/>`).join('')}</svg></div>`;

const positions = [
  [8, 50],
  [26, 24],
  [26, 76],
  [40, 38],
  [43, 66],
  [92, 50],
  [74, 24],
  [74, 76],
  [60, 34],
  [57, 62],
];
const initials = ['YE', 'SI', 'AT', 'HO', 'NB', 'KB', 'RM', 'IL', 'OZ', 'MA'];

export const play = ({
  c,
  escape,
}) => `<div class="team" data-left="${escape(c.play.left)}" data-full="${escape(c.play.full)}" data-you="${escape(c.play.you)}">
<div class="pitch" dir="ltr"><svg viewBox="0 0 150 100" preserveAspectRatio="none" aria-hidden="true"><path d="M4 4H146V96H4ZM75 4V96M4 30H20V70H4M146 30H130V70H146"/><circle cx="75" cy="50" r="14"/></svg>${positions
  .map(
    ([x, y], i) =>
      `<button type="button" style="--x:${x};--y:${y}" data-name="${initials[i]}" aria-pressed="${i % 5 < 2}" aria-label="${escape(c.play.spot)} ${i + 1}">${i % 5 < 2 ? initials[i] : ''}</button>`,
  )
  .join('')}</div>
<div class="spots" aria-hidden="true">${positions.map(() => '<i></i>').join('')}</div>
<output aria-live="polite"></output></div>`;
