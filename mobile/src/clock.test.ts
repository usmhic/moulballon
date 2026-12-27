import { expect, it } from 'vitest';
import { fromPicker, toPicker, withDate } from './clock';

it('reads the same on the picker as in Morocco, in any time zone', () => {
  for (const local of ['2026-12-18T20:00', '2026-07-01T00:30', '2027-02-28T23:45'])
    expect(fromPicker(toPicker(local))).toBe(local);
  expect(toPicker('2026-12-18T20:05').getHours()).toBe(20);
});

it('changes the date and keeps the time', () => {
  expect(withDate('2026-12-18T20:00', '2026-12-25T09:15')).toBe('2026-12-25T20:00');
});
