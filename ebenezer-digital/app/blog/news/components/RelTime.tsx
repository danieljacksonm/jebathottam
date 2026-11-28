import { relativeNewsTime } from "../data";

/** "Updated 5 min ago" differs between server render and hydration by design; don't flag it. */
export function RelTime({ value, from, to = "" }: { value: string; from?: RegExp; to?: string }) {
  const text = relativeNewsTime(value);
  return <span suppressHydrationWarning>{from ? text.replace(from, to) : text}</span>;
}
