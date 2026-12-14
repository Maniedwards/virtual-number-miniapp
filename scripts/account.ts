import { telegramId } from "../supabase/functions/_shared/identity.ts";
import type { AccountView, ReadSource } from "../src/midline.ts";

export async function readOwn(
  raw: string,
  secret: string,
  source: ReadSource,
): Promise<{ status: number; view?: AccountView }> {
  let key: string;
  try {
    key = String(await telegramId(raw, secret));
  } catch {
    return { status: 401 };
  }
  try {
    const data = await source(key);
    if (!data) return { status: 404 };
    const { account, wallet, orders, subscriptions } = data;
    if (
      account.blocked ||
      account.key !== key ||
      [
        ...orders,
        ...subscriptions,
        ...(wallet ? [wallet, ...wallet.transactions] : []),
      ].some((x) => x.owner !== key)
    )
      return { status: 403 };
    const money = (unit: unknown, value: string) => {
      if (
        unit !== "TOMAN" ||
        typeof value !== "string" ||
        !/^-?\d+$/.test(value)
      )
        throw Error("Unverified amount");
      return value;
    };
    return {
      status: 200,
      view: {
        unit: "TOMAN",
        displayName: account.displayName,
        wallet: wallet && {
          balance: money(wallet.unit, wallet.balance),
          transactions: wallet.transactions.map(
            ({ at, reference, unit, deltaToman }) => ({
              at,
              reference,
              deltaToman: money(unit, deltaToman),
            }),
          ),
        },
        orders: orders.map(
          ({ at, reference, unit, title, status, amount }) => ({
            at,
            reference,
            title,
            status,
            amount: money(unit, amount),
          }),
        ),
        subscriptions: subscriptions.map(({ title, endsAt }) => ({
          title,
          endsAt,
        })),
      },
    };
  } catch {
    return { status: 503 };
  }
}
