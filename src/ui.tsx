import { keyFor, read } from "./storage";
import { useState, useEffect } from "react";
import { persist, configure } from "./session";
export function useSaved<T>(key: string, initial: T): [T, (v: T) => boolean] {
  const [v, set] = useState<T>(() => read(key, initial));
  useEffect(() => {
    const refresh = (event: StorageEvent) => {
      if (event.key === keyFor(key)) set(read(key, initial));
    };
    const saved = (event: Event) => {
      if ((event as CustomEvent).detail === key) set(read(key, initial));
    };
    window.addEventListener("storage", refresh);
    window.addEventListener("saved", saved);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("saved", saved);
    };
  }, [key]);
  return [
    v,
    (x) => {
      if (__STAGING__ && ["pricing", "catalog", "offers"].includes(key)) {
        configure(key, x);
        set(x);
        return true;
      }
      return persist(key, x);
    },
  ];
}
export const fa = (v: string | number | bigint) =>
  BigInt(v).toLocaleString("fa-IR");
export const money = (v: string | number | bigint) => fa(v) + " تومان";
export const date = (t: number) =>
  new Date(t).toLocaleString("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  });
