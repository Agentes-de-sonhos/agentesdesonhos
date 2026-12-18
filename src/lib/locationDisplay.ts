/** Portuguese presentation only; stored source data and location IDs stay intact. */
export function locationTextPtBr(value: string): string {
  return value.replace(/\bBrazil\b/gi, "Brasil");
}