export const keyFor = (key: string) =>
  (__STAGING__ ? "mdln:stage:8:" : "mdln:dev:") + key;
export function read<T>(key: string, initial: T): T {
  try {
    return JSON.parse(localStorage.getItem(keyFor(key)) || "null") ?? initial;
  } catch {
    return initial;
  }
}
export type Credit = { time: number; amount: string };
export function startingBalance(credits: Credit[]) {
  return credits.reduce((v, x) => v + BigInt(x.amount), 1500000n);
}
