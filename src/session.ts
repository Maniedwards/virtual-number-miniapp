import { keyFor, type Credit } from "./storage";
import type { Order, Catalog, Offer } from "./commerce";
import type { Settings } from "./pricing";
type Snapshot = {
  notes?: Record<string, string>;
  referral: { link: string; count: number };
  commissions: import("./commerce").Commission[];
  orders: Order[];
  credits: Credit[];
  balance: string;
  pricing?: Settings;
  catalog?: Catalog;
  offers?: Offer[];
};
export async function sandbox(
  action: string,
  input: unknown = {},
): Promise<Snapshot> {
  const response = await fetch("/sandbox/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw Error("sandbox unavailable");
  return response.json();
}
export function warn() {
  window.dispatchEvent(new Event("storage-error"));
}
export function persist(key: string, value: unknown) {
  try {
    localStorage.setItem(keyFor(key), JSON.stringify(value));
    window.dispatchEvent(new CustomEvent("saved", { detail: key }));
    return true;
  } catch {
    warn();
    return false;
  }
}
export async function initialize() {
  const state = await sandbox("state");
  // Reject malformed local snapshots before using them, rather than hiding corruption.
  for (const key of [
    "referral",
    "commissions",
    "catalog",
    "pricing",
    "offers",
    "orders",
    "credits",
  ] as const) {
    const old = localStorage.getItem(keyFor(key));
    if (old && !localStorage.getItem(keyFor("snapshot-started")))
      localStorage.setItem(keyFor("prior:" + key), old);
    if (old && key === "pricing") {
      const snapshot = JSON.parse(old);
      if (
        !snapshot?.rules?.global ||
        !Number.isSafeInteger(+snapshot.rate) ||
        +snapshot.rate <= 0
      ) {
        localStorage.removeItem(keyFor(key));
        throw Error("invalid cache");
      }
    }
    if (state[key] !== undefined) {
      if (!old && Array.isArray(state[key]) && !state[key].length) continue;
      if (JSON.stringify(state[key]) !== old && !persist(key, state[key]))
        throw Error("storage");
    } else localStorage.removeItem(keyFor(key));
  }
  localStorage.setItem(keyFor("snapshot-started"), "yes");
}
// Preserve the submission order of edits made in rapid succession.
let pending = Promise.resolve();
export function configure(key: string, value: unknown) {
  pending = pending
    .then(async () => {
      await sandbox("config", { name: key, value });
      if (!persist(key, value)) throw Error("cache");
    })
    .catch(() => {
      warn();
      window.dispatchEvent(new CustomEvent("saved", { detail: key }));
    });
}
