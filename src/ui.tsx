import { keyFor, read } from "./storage";
import { useState, useEffect } from "react";
export function useSaved<T>(key: string, initial: T): [T, (v: T) => void] {
  const [v, set] = useState<T>(() => read(key, initial));
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === keyFor(key)) set(read(key, initial));
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [key]);
  return [
    v,
    (x) => {
      localStorage.setItem(keyFor(key), JSON.stringify(x));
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
