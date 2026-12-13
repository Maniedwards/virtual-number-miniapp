export function units(value: string, precision = 4) {
  if (!/^\d{1,9}(\.\d+)?$/.test(value)) throw Error("مبلغ نامعتبر");
  const [whole, frac = ""] = value.split(".");
  if (frac.length > precision) throw Error("دقت نامعتبر");
  return BigInt(whole + frac.padEnd(precision, "0"));
}
export function usd(v: bigint) {
  const a = v < 0n ? -v : v;
  return (
    (v < 0n ? "-" : "") + a / 10000n + "." + String(a % 10000n).padStart(4, "0")
  );
}
export type Rule = {
  markup: string;
  extra?: string;
  min?: string;
  fixed?: string;
  until?: number;
};
export type Settings = {
  rate: string;
  adjust: string;
  step: string;
  updated: number;
  pause: boolean;
  rules: Record<string, Rule>;
  costs: Record<string, string>;
  off: string[];
};
export const initial: Settings = {
  rate: "1500000",
  adjust: "0",
  step: "1",
  updated: 0,
  pause: false,
  rules: { global: { markup: "25" } },
  costs: {},
  off: [],
};
export function quote(
  s: Settings,
  id: string,
  cost: string,
  now = Date.now(),
  category?: string,
) {
  const [service, country] = id.split("/");
  const keys = [
    "fixed:" + id,
    "product:" + id,
    id,
    ...(category && category !== "numbers" ? [] : [service, country]),
    "category:" + (category ?? service),
    "global",
  ];
  const key = keys.find(
    (k) => s.rules[k] && (!s.rules[k].until || s.rules[k].until! > now),
  )!;
  const r = s.rules[key],
    buy = units(s.costs[id] ?? cost),
    rate = units(s.rate, 0) + units(s.adjust, 0),
    step = units(s.step, 0);
  const calculated =
    (buy * (10000n + units(r.markup, 2)) + 5000n) / 10000n +
    units(r.extra || "0");
  const floor = buy + units(r.min || "0");
  const sale = r.fixed
    ? units(r.fixed)
    : calculated < floor
      ? floor
      : calculated;
  if (!units(s.rate, 0) || !step || !buy || !sale || !rate)
    throw Error("مقدار صفر");
  const irr = ((sale * rate + 5000n * step) / (10000n * step)) * step;
  if (!irr) throw Error("قیمت صفر");
  return {
    key,
    sale,
    irr,
    rate,
    profit: sale - buy,
    gain: irr - (buy * rate + 5000n) / 10000n,
  };
}
