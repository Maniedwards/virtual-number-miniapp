import { test, expect } from "vitest";
import {
  catalog,
  flatten,
  settle,
  commissionTotal,
  discount,
  subscription,
  DAY,
} from "./commerce";
import { fixture, offers } from "./fixtures";
import { initial, quote } from "./pricing";
import { nextRate } from "./midline";
const item = catalog(fixture, initial, []).find((p) => p.id === "ai/chat")!;
const request = {
  id: item.id,
  rate: item.rate,
  price: item.price,
  plan: item.country,
  expires: 100,
  coupon: "mdln10",
  due: "202500",
  operation: "test",
};
const order = settle(request, fixture, initial, offers, [], 300000n, 10);
test("empty and hidden catalogs", () => {
  expect(flatten({ goods: [], numbers: [], categories: [] })).toEqual([]);
  expect(
    flatten({
      ...fixture,
      categories: fixture.categories.filter((x) => x.id !== "ai"),
    }).some((x) => x.id === item.id),
  ).toBe(false);
});
test("dynamic group, plan selection and activation", () => {
  const c = structuredClone(fixture);
  c.categories.push({ id: "new", hidden: false, title: "new" });
  c.goods[0].category = "new";
  expect(
    flatten(c)
      .filter((p) => p.category === "new")
      .map((p) => p.days),
  ).toEqual([30, 90]);
  c.goods[0].active = false;
  expect(flatten(c).some((p) => p.category === "new")).toBe(false);
});
test("stock and exact order snapshot", () => {
  expect(order.amount).toBe("202500");
  expect(order.original).toBe("225000");
  const updated = catalog(fixture, { ...initial, rate: "200000" }, [
    order,
  ]).find((x) => x.id === item.id)!;
  expect(updated.stock).toBe(item.stock - 1);
  expect(updated.price).toBe("300000");
  expect(order.rate).toBe("150000");
});
test("eligibility and discount restrictions", () => {
  const rule = offers[0];
  for (const change of [
    { category: "other" },
    { product: "other" },
    { active: false },
    { first: true },
    { limit: 1 },
    { perUser: 1 },
    { start: "2099-01-01" },
    { end: "2000-01-01" },
    { minimum: "225001" },
  ]) {
    expect(
      discount(item, rule.code, [{ ...rule, ...change }], [order]).valid,
    ).toBe(false);
  }
  expect(
    discount(item, rule.code, [{ ...rule, perUser: 1 }], [order], "someone")
      .valid,
  ).toBe(true);
  expect(discount(item, rule.code, [{ ...rule, cap: "12" }], []).off).toBe(
    "12",
  );
  expect(
    discount(item, rule.code, [{ ...rule, kind: "fixed", value: "400000" }], [])
      .due,
  ).toBe("0");
});
test("reject stale, forged and unaffordable orders", () => {
  for (const change of [
    { expires: 1 },
    { price: "1" },
    { due: "0" },
    { plan: "new" },
    { rate: "4" },
    { coupon: "other" },
  ])
    expect(() =>
      settle(
        { ...request, ...change },
        fixture,
        initial,
        offers,
        [],
        300000n,
        10,
      ),
    ).toThrow();
  expect(() => settle(request, fixture, initial, offers, [], 0n, 10)).toThrow();
});
test("renewal extends previous expiry and reminders change at threshold", () => {
  const renewed = settle(
    request,
    fixture,
    initial,
    offers,
    [order],
    300000n,
    12,
  );
  expect(renewed.expires).toBe(10 + 60 * DAY);
  expect(subscription(order, 5, 10).status).toBe("فعال");
  expect(subscription(order, 5, 10 + 25 * DAY).status).toBe("نزدیک انقضا");
  expect(subscription(order, 5, 10 + 30 * DAY).status).toBe("منقضی");
});
test("commissions have no dependence on buyer history", () => {
  expect(commissionTotal([])).toBe(0n);
  expect(
    commissionTotal(
      [{ ref: "x", amount: "90", status: "در انتظار", time: 0 }],
      "تأیید شده",
    ),
  ).toBe(0n);
});
test("category rule precedes global but yields to overrides", () => {
  const settings = {
    ...initial,
    rules: { ...initial.rules, "category:ai": { markup: "10" } },
  };
  expect(quote(settings, item.id, "1").toman).toBe(165000n);
  expect(
    quote(
      {
        ...settings,
        rules: {
          ...settings.rules,
          ["fixed:" + item.id]: { fixed: "150000", markup: "12" },
        },
      },
      item.id,
      "1",
    ).toman,
  ).toBe(150000n);
});
test("rate adapter respects interval and rejects failures", async () => {
  const broken = {
    unit: "IRR/USD" as const,
    read: async () => {
      throw Error("offline");
    },
  };
  expect(await nextRate(broken, 100, 1, 110)).toBeUndefined();
  await expect(nextRate(broken, 0, 1)).rejects.toThrow("offline");
  await expect(
    nextRate({ ...broken, read: async () => "0" }, 0, 1),
  ).rejects.toThrow();
});

test("exchange feeds normalize to toman once", async () => {
  const fromRial = await nextRate(
    { unit: "IRR/USD", read: async () => "1500005" },
    0,
    1,
  );
  expect(fromRial?.rate).toBe("150001");
  const fromToman = await nextRate(
    { unit: "TOMAN/USD", read: async () => fromRial!.rate },
    0,
    1,
  );
  expect(fromToman?.rate).toBe(fromRial?.rate);
});
