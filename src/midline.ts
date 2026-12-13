// Normalized contracts only. No database type or denomination is inferred.
import type { Item, Order, RequestQuote, Commission } from "./commerce";
export type Account = { key: string; displayName: string; blocked: boolean };
export type Transaction = {
  id: string;
  reference: string;
  deltaIRR: string;
  at: number;
};
export interface MidLine {
  account(): Promise<Account>;
  wallet(): Promise<{
    unit: "IRR";
    balance: string;
    transactions: Transaction[];
  }>;
  catalog(): Promise<Item[]>;
  history(): Promise<Order[]>;
  purchase(input: RequestQuote): Promise<Order>;
  referral(): Promise<{
    url?: string;
    referrals: number;
    commissions: Commission[];
  }>;
  tickets(): Promise<Ticket[]>;
}
export type Ticket = {
  id: string;
  subject: string;
  category: string;
  order: string;
  status: string;
  assigned: string;
  messages: { text: string; at: number; admin: boolean }[];
};
export type RateSource = { unit: "IRR/USD"; read: () => Promise<string> };
export async function nextRate(
  source: RateSource,
  last: number,
  minutes: number,
  now = Date.now(),
) {
  if (!Number.isSafeInteger(minutes) || minutes < 1) throw Error("interval");
  if (now - last < minutes * 60000) return;
  const rate = await source.read();
  if (
    source.unit !== "IRR/USD" ||
    !/^\d{1,9}$/.test(rate) ||
    BigInt(rate) <= 0n
  )
    throw Error("rate");
  return { rate, updated: now };
}

// Verified, normalized read model. No raw database status or expiry inference.
export type AccountView = {
  displayName: Account["displayName"];
  wallet: null | {
    balance: string;
    transactions: Pick<Transaction, "at" | "reference" | "deltaIRR">[];
  };
  orders: {
    reference: string;
    title: string;
    amount: string;
    status: string;
    at: number;
  }[];
  subscriptions: { title: string; endsAt: number }[];
};
export type OwnedSnapshot = {
  account: Account;
  wallet: null | {
    unit: unknown;
    balance: string;
    owner: string;
    transactions: (Transaction & { owner: string; unit: unknown })[];
  };
  orders: (AccountView["orders"][number] & { owner: string; unit: unknown })[];
  subscriptions: (AccountView["subscriptions"][number] & { owner: string })[];
};
export type ReadSource = (verifiedKey: string) => Promise<OwnedSnapshot | null>;
