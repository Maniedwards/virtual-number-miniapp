import { expect, test } from "vitest";
import { initial, quote, units } from "./pricing";
const id = "s0/c0";
test("IRR", () => expect(quote(initial, id, "0.80").irr).toBe(1500000n));
test("priority and expiry", () => {
  const s = {
    ...initial,
    rules: {
      ...initial.rules,
      s0: { markup: "10" },
      c0: { markup: "20" },
      [id]: { markup: "30" },
      ["product:" + id]: { markup: "40" },
      ["fixed:" + id]: { markup: "0", fixed: "0.5", until: 100 },
    },
  };
  expect(quote(s, id, "1", 99).profit).toBe(-5000n);
  expect(quote(s, id, "1", 100).sale).toBe(14000n);
});
test("half up", () =>
  expect(quote({ ...initial, step: "1000", rate: "1250" }, id, "1.6").irr).toBe(
    3000n,
  ));
test("precision", () => expect(() => units("0.00001")).toThrow());
test("minimum", () =>
  expect(
    quote(
      {
        ...initial,
        rules: { global: { markup: "0", extra: "0.1", min: "0.2" } },
      },
      id,
      "1",
    ).sale,
  ).toBe(12000n));
