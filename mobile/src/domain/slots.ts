import type { Slot } from '#lib/api/types.js';

/** A booking can last up to three free slots in a row. */
export const MAX_SLOTS = 3;

/** How many slots in a row are free from `startsAt` on; 0 when it is taken or gone. */
export function freeInARow(slots: readonly Slot[], startsAt: string | null): number {
  const first = slots.findIndex((slot) => slot.startsAt === startsAt);
  if (first < 0) return 0;
  let n = 0;
  while (n < MAX_SLOTS && slots[first + n]?.available) n++;
  return n;
}

/** What `count` slots from `startsAt` on cost, in cents. */
export function priceOf(slots: readonly Slot[], startsAt: string | null, count: number): number {
  const first = slots.findIndex((slot) => slot.startsAt === startsAt);
  if (first < 0) return 0;
  return slots.slice(first, first + count).reduce((sum, slot) => sum + slot.priceCents, 0);
}
