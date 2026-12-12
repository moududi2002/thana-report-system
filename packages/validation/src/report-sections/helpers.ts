// packages/validation/src/report-sections/helpers.ts
import type { Ref } from "../report-calc";

/** পেজ নম্বর বসিয়ে কী-নির্মাতা: keyOf(2)(31) → "2:31" */
export const keyOf =
  (page: number) =>
  (k: number): Ref =>
    `${page}:${k}`;

/** base-এর সাথে offset যোগ করে কলাম-আইডি → কী মানচিত্র */
export function cellsOf(
  page: number,
  base: number,
  offsets: Record<string, number>,
): Record<string, Ref> {
  const key = keyOf(page);
  return Object.fromEntries(Object.entries(offsets).map(([id, off]) => [id, key(base + off)]));
}