import { midlineAccountSource } from "../scripts/midline-account";
import { expect, test } from "vitest";
import { createHmac, randomUUID } from "node:crypto";
import { readOwn } from "../scripts/account";
import type { OwnedSnapshot } from "./midline";
const secret = randomUUID(),
  owner = "123";
const time = Math.floor(Date.now() / 1000);
const data = "auth_date=" + time + '&user={"id":123}';
const key = createHmac("sha256", "WebAppData").update(secret).digest();
const raw =
  data +
  "&hash=" +
  createHmac("sha256", key).update(data.replace("&", "\n")).digest("hex");
const base: OwnedSnapshot = {
  account: { key: owner, displayName: "sample", blocked: false },
  wallet: {
    owner,
    unit: "TOMAN",
    balance: "9007199254740993",
    transactions: [
      {
        id: "private",
        owner,
        unit: "TOMAN",
        at: 1,
        reference: "a",
        deltaToman: "-20",
      },
    ],
  },
  orders: [
    {
      owner,
      unit: "TOMAN",
      reference: "a",
      title: "x",
      status: "demo",
      at: 1,
      amount: "20",
    },
  ],
  subscriptions: [{ owner, title: "x", endsAt: 2 }],
};
const read = (s: OwnedSnapshot | null) =>
  readOwn(raw, secret, async (k) => (k === owner ? s : null));
test("own projection and exact amounts", async () => {
  const { view } = await read(base);
  expect(view?.wallet?.balance).toBe("9007199254740993");
  expect(view?.wallet?.transactions).toEqual([
    { reference: "a", at: 1, deltaToman: "-20" },
  ]);
  expect(view?.orders[0].amount).toBe("20");
  expect(view?.subscriptions).toEqual([{ title: "x", endsAt: 2 }]);
});
test("invalid launch never reads", async () => {
  let called = false;
  expect(
    (
      await readOwn(raw.replace("123", "456"), secret, async () => {
        called = true;
        return base;
      })
    ).status,
  ).toBe(401);
  expect(called).toBe(false);
});
test("foreign records fail closed", async () => {
  for (const row of [
    "account",
    "wallet",
    "orders",
    "subscriptions",
    "transactions",
  ]) {
    const s = structuredClone(base);
    if (row === "account") s.account.key = "456";
    else if (row === "wallet") s.wallet!.owner = "456";
    else if (row === "transactions") s.wallet!.transactions[0].owner = "456";
    else if (row === "orders" || row === "subscriptions")
      s[row][0].owner = "456";
    expect(await read(s)).toEqual({ status: 403 });
  }
});
test("missing account or wallet", async () => {
  expect(await read(null)).toEqual({ status: 404 });
  expect((await read({ ...base, wallet: null })).view?.wallet).toBeNull();
});
test("offline and unconfirmed currency", async () => {
  expect(
    await readOwn(raw, secret, async () => {
      throw Error();
    }),
  ).toEqual({ status: 503 });
  expect(
    await read({ ...base, wallet: { ...base.wallet!, unit: null } }),
  ).toEqual({ status: 503 });
  expect(
    await read({ ...base, orders: [{ ...base.orders[0], unit: "unknown" }] }),
  ).toEqual({ status: 503 });
});

test("MidLine toman amounts reach the read model unchanged", async () => {
  const source = midlineAccountSource(async (_statement, args) => {
    expect(args).toEqual([owner]);
    const at = "2026-12-13T00:00:00Z";
    return {
      account: base.account,
      balance: "83000",
      transactions: [
        { id: "1", owner, amount: "-17000", reference: "D-12", at },
      ],
      orders: [
        {
          owner,
          amount: "17000",
          reference: "D-12",
          title: "Sample",
          status: "demo",
          at,
        },
      ],
    };
  });
  const result = await readOwn(raw, secret, source);
  expect(result.view?.unit).toBe("TOMAN");
  expect(result.view?.wallet?.balance).toBe("83000");
  expect(result.view?.wallet?.transactions[0].deltaToman).toBe("-17000");
  expect(result.view?.orders[0].amount).toBe("17000");
});
