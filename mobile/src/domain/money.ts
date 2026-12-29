/** "150" or "150,50" dirhams, also in Arabic digits, as cents; undefined when it is not an amount. */
export function toCents(typed: string): number | undefined {
  const text = typed
    .trim()
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[,٫]/, '.');
  if (text === '') return 0;
  return /^\d+(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : undefined;
}
