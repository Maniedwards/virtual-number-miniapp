import { expect, test } from "vitest";
import { initial, quote, units } from "./pricing";
const id = "s0/c0";
test("TOMAN", () => expect(quote(initial, id, "0.80").toman).toBe(150000n));
test("priority and expiry", () => {
  const s = {
    ...initial,
    rules: {
      ...initial.rules,
      s0: { markup: "10" },
      c0: { markup: "20" },
      [id]: { markup: "30" },
      ["product:" + id]: { markup: "40" },
      ["fixed:" + id]: { markup: "0", fixed: "75000", until: 100 },
    },
  };
  expect(quote(s, id, "1", 99).gain).toBe(-75000n);
  expect(quote(s, id, "1", 100).toman).toBe(210000n);
});
test("half up", () =>
  expect(
    quote({ ...initial, step: "1000", rate: "1250" }, id, "1.6").toman,
  ).toBe(3000n));
test("precision", () => expect(() => units("0.00001")).toThrow());
test("minimum", () =>
  expect(
    quote(
      {
        ...initial,
        rules: { global: { markup: "0", extra: "15000", min: "30000" } },
      },
      id,
      "1",
    ).toman,
  ).toBe(180000n));
