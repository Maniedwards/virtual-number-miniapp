import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(readFileSync("supabase/review/001_mdln.sql", "utf8"));
await db.exec(readFileSync("supabase/review/002_catalog.sql", "utf8"));
await db.exec(
  "insert into mdln.catalog_map values ('sample','local','1','sample','US')",
);
assert.equal(
  (await db.query("select enabled from mdln.catalog_map")).rows[0].enabled,
  false,
);
const id = (n) => "'00000000-0000-0000-0000-00000000000" + n + "'";
const a = id(1),
  q = id(2);
await db.exec(`insert into mdln.profiles(id) values(${a});
insert into mdln.wallets(owner_id) values(${a});
select mdln.post(${id(3)},${a},100,'test');
insert into mdln.rates(irr,source) values(1500000,'test');
insert into mdln.quotes values(${q},${a},'test',1,40,now()+interval '1 hour');
select mdln.reserve(${q},${a});select mdln.reserve(${q},${a});`);
await assert.rejects(
  db.exec(`select mdln.post(${id(4)},${a},-61,'test')`),
  /check constraint/,
);
await assert.rejects(
  db.exec(`select mdln.post(${id(3)},${a},90,'test')`),
  /mismatch/,
);
assert.equal(
  (await db.query("select balance from mdln.wallets")).rows[0].balance,
  60,
);
assert.equal(
  (await db.query("select count(*) n from mdln.ledger")).rows[0].n,
  2,
);
await db.close();

const { createStore } = await import("../scripts/sandbox.mjs");
const run = createStore(":memory:");
const buy = {
  id: "s0/c0",
  price: "690000",
  rate: "1500000",
  plan: "آمریکا",
  expires: Date.now() + 90000,
  due: "690000",
  coupon: "",
  operation: crypto.randomUUID(),
};
assert.throws(() =>
  run("test", "config", { name: "pricing", value: {} }, false),
);
assert.equal(run("test", "buy", buy, false).balance, "810000");
assert.equal(run("test", "buy", buy, false).orders.length, 1);
assert.throws(() => run("test", "buy", { ...buy, due: "1" }, false));
assert.throws(() =>
  run(
    "test",
    "buy",
    { ...buy, due: "1", operation: crypto.randomUUID() },
    false,
  ),
);
assert.equal(run("test", "state", {}, false).balance, "810000");
assert.equal(run("other", "state", {}, false).balance, "1500000");
const credit = { operation: crypto.randomUUID() };
assert.equal(run("test", "credit", credit, false).balance, "1810000");
assert.equal(run("test", "credit", credit, false).balance, "1810000");
assert.throws(() =>
  run("test", "admin-notes", { notes: { ticket: "sample" } }, false),
);
assert.equal(
  run("test", "admin-notes", { notes: { ticket: "sample" } }, true).notes
    .ticket,
  "sample",
);
assert.equal(run("test", "state", {}, false).notes, undefined);
