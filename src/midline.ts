// Normalized contracts only. No database type or denomination is inferred.
import type { Item, Order, RequestQuote, Commission } from "./commerce";
export type Account = { key: string; displayName: string; blocked: boolean };
export type Transaction = {
  id: string;
  reference: string;
  deltaToman: string;
  at: number;
};
export interface MidLine {
  account(): Promise<Account>;
  wallet(): Promise<{
    unit: "TOMAN";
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
export type RateSource = {
  unit: "IRR/USD" | "TOMAN/USD";
  read: () => Promise<string>;
};
export async function nextRate(
  source: RateSource,
  last: number,
  minutes: number,
  now = Date.now(),
) {
  if (!Number.isSafeInteger(minutes) || minutes < 1) throw Error("interval");
  if (now - last < minutes * 60000) return;
  const input = await source.read();
  if (!/^\d{1,10}$/.test(input)) throw Error("rate");
  const amount = BigInt(input);
  // Pricing accepts whole tomans. Round a half-toman up at ingestion.
  const rate = source.unit === "IRR/USD" ? (amount + 5n) / 10n : amount;
  if (rate <= 0n || rate > 999999999n) throw Error("rate");
  return { rate: String(rate), unit: "TOMAN/USD" as const, updated: now };
}

// Verified, normalized read model. No raw database status or expiry inference.
export type AccountView = {
  unit: "TOMAN";
  displayName: Account["displayName"];
  wallet: null | {
    balance: string;
    transactions: Pick<Transaction, "at" | "reference" | "deltaToman">[];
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
