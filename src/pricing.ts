export function units(value: string, precision = 4) {
  if (!/^\d{1,9}(\.\d+)?$/.test(value)) throw Error("مبلغ نامعتبر");
  const [whole, frac = ""] = value.split(".");
  if (frac.length > precision) throw Error("دقت نامعتبر");
  return BigInt(whole + frac.padEnd(precision, "0"));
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
  rate: "150000",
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
  // Preserve the supplier cost at USD precision until settlement in whole tomans.
  const scaledCost = buy * rate * 10000n;
  const scale = 100000000n;
  const calculated =
    buy * rate * (10000n + units(r.markup, 2)) +
    units(r.extra || "0", 0) * scale;
  const minimum = scaledCost + units(r.min || "0", 0) * scale;
  const sale = r.fixed
    ? units(r.fixed, 0) * scale
    : calculated < minimum
      ? minimum
      : calculated;
  if (!units(s.rate, 0) || !step || !buy || !sale || !rate)
    throw Error("مقدار صفر");
  const toman = ((sale + (scale * step) / 2n) / (scale * step)) * step;
  if (!toman) throw Error("قیمت صفر");
  const settled = toman * scale;
  return {
    key,
    sale: settled,
    toman,
    rate,
    profit: settled - scaledCost,
    gain: toman - (scaledCost + scale / 2n) / scale,
  };
}
