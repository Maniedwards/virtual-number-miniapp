import type { OwnedSnapshot, ReadSource } from "../src/midline.ts";

type AccountRows = {
  account: OwnedSnapshot["account"];
  balance: string | null;
  transactions: {
    id: string;
    owner: string;
    reference: string;
    amount: string;
    at: string;
  }[];
  orders: {
    owner: string;
    reference: string;
    title: string;
    amount: string;
    status: string;
    at: string;
  }[];
};

// The database driver must bind parameters and use a read-only role.
export type ReadAccountRows = (
  statement: string,
  parameters: readonly [string],
) => Promise<AccountRows | null>;

export const accountQuery = `
select jsonb_build_object(
  'key', u.tg_id::text,
  'displayName', coalesce(nullif(concat_ws(' ', u.first_name, u.last_name), ''), u.username, ''),
  'blocked', u.is_banned
) as account,
w.balance::text as balance,
coalesce((
  select jsonb_agg(to_jsonb(tx) order by tx.at desc, tx.id desc)
  from (
    select id::text as id, tg_id::text as owner,
           coalesce(ref_id::text, id::text) as reference,
           amount::text as amount, created_at as at
    from public.wallet_tx
    where tg_id = u.tg_id
    order by created_at desc, id desc limit 50
  ) tx
), '[]'::jsonb) as transactions,
coalesce((
  select jsonb_agg(to_jsonb(o) order by o.at desc, o.reference desc)
  from (
    select tg_id::text as owner, id::text as reference,
           product_title as title, total::text as amount, status,
           created_at as at
    from public.orders
    where tg_id = u.tg_id
    order by created_at desc, id desc limit 50
  ) o
), '[]'::jsonb) as orders
from public.users u
left join public.wallets w on w.tg_id = u.tg_id
where u.tg_id = $1::bigint
`;

export function validateToman(value: string): string {
  if (typeof value !== "string" || !/^-?\d+$/.test(value))
    throw new Error("Invalid MidLine amount");
  return value;
}

function timestamp(value: string): number {
  const result = Date.parse(value);
  if (!Number.isFinite(result)) throw new Error("Invalid MidLine timestamp");
  return result;
}

export function midlineAccountSource(query: ReadAccountRows): ReadSource {
  return async (verifiedKey) => {
    if (!/^[1-9]\d{0,18}$/.test(verifiedKey))
      throw new Error("Invalid Telegram identity");

    const rows = await query(accountQuery, [verifiedKey]);
    if (!rows) return null;

    return {
      account: rows.account,
      wallet:
        rows.balance === null
          ? null
          : {
              owner: rows.account.key,
              unit: "TOMAN",
              balance: validateToman(rows.balance),
              transactions: rows.transactions.map(
                ({ amount, at, ...entry }) => ({
                  ...entry,
                  unit: "TOMAN",
                  deltaToman: validateToman(amount),
                  at: timestamp(at),
                }),
              ),
            },
      orders: rows.orders.map(({ amount, at, ...order }) => ({
        ...order,
        unit: "TOMAN",
        amount: validateToman(amount),
        at: timestamp(at),
      })),
      // Populate after verifying the production subscription eligibility rules.
      subscriptions: [],
    };
  };
}
