import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { fixture, offers } from "../src/fixtures.ts";
import { initial } from "../src/pricing.ts";
import { settle, catalog } from "../src/commerce.ts";

// Each browser gets its own isolated store, including its own admin configuration.
export function createStore(path) {
  const db = new DatabaseSync(path);
  db.exec(`create table journal (scope text, operation text, kind text, delta text, detail text, primary key(scope,operation));
 create table config (scope text, name text, value text, primary key(scope,name));`);
  const rows = db.prepare(
    "select * from journal where scope=? order by rowid desc",
  );
  const config = db.prepare("select * from config where scope=?");
  function state(scope) {
    const data = {
      orders: [],
      credits: [],
      balance: "150000",
      // Explicit sandbox fixtures unrelated to buyer activity.
      referral: { link: "", count: 2 },
      commissions: [
        {
          ref: "DEMO-001",
          time: 1767225600000,
          status: "تأیید شده",
          amount: "3500",
        },
        {
          ref: "DEMO-002",
          time: 1767312000000,
          status: "در انتظار",
          amount: "2000",
        },
      ],
    };
    for (const row of rows.all(scope)) {
      data[row.kind].push(JSON.parse(row.detail));
      data.balance = String(BigInt(data.balance) + BigInt(row.delta));
    }
    for (const row of config.all(scope)) data[row.name] = JSON.parse(row.value);
    return data;
  }
  return (scope, action, input, admin) => {
    db.exec("begin immediate");
    try {
      const current = state(scope);
      if (action === "admin-notes") {
        if (!admin) throw Error("role");
        if (input.notes)
          db.prepare("insert or replace into config values (?,?,?)").run(
            scope,
            "notes",
            JSON.stringify(input.notes),
          );
      } else if (action === "config") {
        if (!admin || !["pricing", "catalog", "offers"].includes(input.name))
          throw Error("role");
        const draft = { ...current, [input.name]: input.value };
        catalog(
          draft.catalog ?? fixture,
          draft.pricing ?? initial,
          current.orders,
        );
        db.prepare("insert or replace into config values (?,?,?)").run(
          scope,
          input.name,
          JSON.stringify(input.value),
        );
      } else if (action === "buy" || action === "credit") {
        if (!/^[a-f0-9-]{36}$/.test(input.operation)) throw Error("reference");
        const prior = db
          .prepare("select * from journal where scope=? and operation=?")
          .get(scope, input.operation);
        const kind = action === "buy" ? "orders" : "credits";
        if (prior) {
          const detail = JSON.parse(prior.detail);
          if (
            prior.kind !== kind ||
            (kind === "orders" &&
              (detail.product !== input.id ||
                detail.amount !== input.due ||
                detail.rate !== input.rate ||
                detail.code !== input.coupon.trim().toUpperCase()))
          )
            throw Error("conflict");
        } else {
          const entry =
            action === "buy"
              ? settle(
                  input,
                  current.catalog ?? fixture,
                  current.pricing ?? initial,
                  current.offers ?? offers,
                  current.orders,
                  BigInt(current.balance),
                )
              : { time: Date.now(), amount: "100000" };
          db.prepare("insert into journal values (?,?,?,?,?)").run(
            scope,
            input.operation,
            kind,
            String(BigInt(entry.amount) * (action === "buy" ? -1n : 1n)),
            JSON.stringify(entry),
          );
        }
      } else if (action !== "state") throw Error("action");
      const result = state(scope);
      if (action !== "admin-notes") delete result.notes;
      db.exec("commit");
      return result;
    } catch (e) {
      db.exec("rollback");
      throw e;
    }
  };
}
export function endpoint(path) {
  const run = createStore(path);
  return async (req, res, action, allowed) => {
    if (
      req.method !== "POST" ||
      req.headers["content-type"] !== "application/json"
    )
      return res.writeHead(405).end();
    const scope = req.headers.cookie?.match(
      /(?:^|; *)mdln_toman_box=([a-f0-9]{48})(?:;|$)/,
    )?.[1];
    if (!scope && action !== "state") return res.writeHead(409).end();
    const key = scope || randomBytes(24).toString("hex");
    if (!scope)
      res.setHeader(
        "Set-Cookie",
        "mdln_toman_box=" +
          key +
          "; Path=/; SameSite=Strict; HttpOnly; Max-Age=86400; Secure",
      );
    try {
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 4000000) return res.writeHead(413).end();
      }
      const value = run(key, action, JSON.parse(raw), allowed);
      res
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify(value));
    } catch {
      res.writeHead(409).end();
    }
  };
}
