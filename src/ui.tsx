import { useState } from "react";
export function useSaved<T>(key: string, initial: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(
    () => JSON.parse(localStorage.getItem(key) || "null") ?? initial,
  );
  return [
    v,
    (x) => {
      localStorage.setItem(key, JSON.stringify(x));
      set(x);
    },
  ];
}
export const fa = (v: string | number | bigint) =>
  BigInt(v).toLocaleString("fa-IR");
export const money = (v: string | number | bigint) => fa(v) + " ریال";
export const date = (t: number) =>
  new Date(t).toLocaleString("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
