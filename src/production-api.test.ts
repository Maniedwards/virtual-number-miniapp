import { createHmac, randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { createHandler } from "../supabase/functions/mdln-v2-read/handler";
import { midlineAccountSource } from "../scripts/midline-account";

const origin = "https://mdln.ir";
const secret = randomUUID();
const signed = new URLSearchParams({
  auth_date: String(Math.floor(Date.now() / 1000)),
  user: JSON.stringify({ id: 101 }),
});
const key = createHmac("sha256", "WebAppData").update(secret).digest();
signed.set(
  "hash",
  createHmac("sha256", key)
    .update([...signed].map(([k, v]) => k + "=" + v).join("\n"))
    .digest("hex"),
);
const handler = createHandler({
  origin,
  secret,
  source: midlineAccountSource(async (_query, [verified]) => {
    expect(verified).toBe("101");
    return {
      account: { key: verified, displayName: "کاربر نمونه", blocked: false },
      balance: "83000",
      transactions: [],
      orders: [],
    };
  }),
  catalog: async () => [
    { id: "1", title: "محصول", description: "", price: "17000" },
  ],
});
function request(initData: string, from = origin) {
  return new Request("https://example.test/functions/v1/mdln-v2-read", {
    method: "POST",
    headers: { Origin: from, "Content-Type": "application/json" },
    body: JSON.stringify({ initData, userId: "999" }),
  });
}
test("production endpoint derives ownership from signed initData and preserves toman", async () => {
  const response = await handler(request(signed.toString()));
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  const body = await response.json();
  expect(body.account.unit).toBe("TOMAN");
  expect(body.account.wallet.balance).toBe("83000");
  expect(body.products[0].price).toBe("17000");
});
test("rejects forged initData and unexpected origins", async () => {
  expect((await handler(request("user=101"))).status).toBe(401);
  expect(
    (await handler(request(signed.toString(), "https://example.test"))).status,
  ).toBe(403);
});
