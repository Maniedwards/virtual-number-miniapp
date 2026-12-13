import { createHmac, randomUUID } from "node:crypto";
import { readOwn } from "./account.ts";

// Only synthetic identities signed by this process. Never accept a customer ID.
const secret = randomUUID();
function launch() {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: 101 }),
  });
  const key = createHmac("sha256", "WebAppData").update(secret).digest();
  const check = Array.from(params, ([k, v]) => k + "=" + v).join("\n");
  params.set("hash", createHmac("sha256", key).update(check).digest("hex"));
  return params.toString();
}
export async function accountRoute(req, res) {
  if (req.method !== "GET" || req.url !== "/fixture/account")
    return res.writeHead(400).end();
  const owner = "101",
    unit = "TOMAN",
    reference = "D-12",
    at = 1796000000000,
    title = "طرح آموزشی";
  const result = await readOwn(launch(), secret, async (key) =>
    key !== owner
      ? null
      : {
          account: { key, blocked: false, displayName: "کاربر نمونه" },
          wallet: {
            owner,
            unit,
            balance: "83000",
            transactions: [
              { id: "2", owner, unit, reference, deltaToman: "-17000", at },
              {
                id: "1",
                owner,
                unit,
                reference: "D-11",
                deltaToman: "100000",
                at: at - 3600000,
              },
            ],
          },
          orders: [
            {
              owner,
              unit,
              reference,
              title,
              amount: "17000",
              at,
              status: "تحویل آزمایشی",
            },
          ],
          subscriptions: [{ owner, title, endsAt: at + 30 * 86400000 }],
        },
  );
  res
    .writeHead(result.status, { "Content-Type": "application/json" })
    .end(JSON.stringify(result.view));
}
