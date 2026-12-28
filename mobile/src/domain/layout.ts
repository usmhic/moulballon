/** The widest a page of text and forms gets; longer lines are tiring to read. */
const PAGE = 640;
/** The widest a list of cards gets, on the largest tablets. */
const LIST = 1120;
/** The narrowest a card may be before a list drops a column. */
const CARD = 330;
const GUTTER = 16;

export interface Layout {
  page: { maxWidth: number; paddingHorizontal: number };
  list: { maxWidth: number; paddingHorizontal: number };
  columns: number;
}

/**
 * How pages use a window: one column on phones, and centred pages and two or three cards side by side
 * on tablets, foldables and phones on their side. `inset` is what the notch takes from the sides.
 */
export function layoutFor(width: number, inset = 0): Layout {
  const fit = (content: number) => {
    const maxWidth = content + 2 * GUTTER;
    // What is already free beside a centred page counts towards the notch.
    const beside = Math.max(0, (width - maxWidth) / 2);
    return { maxWidth, paddingHorizontal: Math.max(GUTTER, inset - beside) };
  };
  const list = fit(LIST);
  const room = Math.min(width, list.maxWidth) - 2 * list.paddingHorizontal;
  return {
    page: fit(PAGE),
    list,
    columns: Math.min(3, Math.max(1, Math.floor(room / CARD))),
  };
}

/** Fills up the last row, so a lonely card stays as wide as the ones above it. */
export function inRows<T>(items: readonly T[], columns: number): (T | null)[] {
  const missing = (columns - (items.length % columns)) % columns;
  return [...items, ...Array<null>(missing).fill(null)];
}
