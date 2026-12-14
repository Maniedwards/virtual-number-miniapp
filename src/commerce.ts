import { quote, units, type Settings } from "./pricing.ts";
export type Category = { id: string; title: string; hidden: boolean };
export type Plan = {
  id: string;
  title: string;
  days: number;
  cost: string;
  stock: number;
};
export type Good = {
  id: string;
  title: string;
  category: string;
  description: string;
  features: string;
  delivery: string;
  warranty: string;
  conditions: string;
  faq: string;
  instructions: string;
  logo: string;
  active: boolean;
  plans: Plan[];
};
export type Product = {
  id: string;
  group: string;
  name: string;
  category: string;
  i: number;
  j: number;
  prefix: string;
  flag: string;
  country: string;
  duration: string;
  popularity: number;
  days: number;
  cost: string;
  stock: number;
};
export type Catalog = {
  categories: Category[];
  goods: Good[];
  numbers: Product[];
};
export type Offer = {
  code: string;
  kind: "percent" | "fixed";
  value: string;
  active: boolean;
  cap: string;
  minimum: string;
  start: string;
  end: string;
  limit: number;
  perUser: number;
  category: string;
  product: string;
  first: boolean;
};
export type Order = {
  id: string;
  product: string;
  time: number;
  amount: string;
  rate: string;
  status: string;
  title?: string;
  plan?: string;
  group?: string;
  days?: number;
  expires?: number;
  start?: number;
  code?: string;
  original?: string;
  discount?: string;
  owner?: string;
  instructions?: string;
};
export function flatten(c: Catalog, all = false): Product[] {
  const visible = (id: string) =>
    all || c.categories.some((x) => x.id === id && !x.hidden);
  return [
    ...c.numbers.filter((p) => visible(p.category)),
    ...c.goods
      .filter((g) => (all || g.active) && visible(g.category))
      .flatMap((g) =>
        g.plans.map((p, j) => {
          const duration = p.days
            ? p.days.toLocaleString("fa-IR") + " روز"
            : "دائمی";
          return {
            id: p.id,
            group: g.id,
            name: g.title,
            category: g.category,
            i: g.category === "ai" ? 6 : 7,
            j,
            country: p.title + " · " + duration,
            prefix: "",
            flag: "",
            duration,
            popularity: 0,
            days: p.days,
            cost: p.cost,
            stock: p.stock,
          };
        }),
      ),
  ];
}
export function catalog(
  c: Catalog,
  s: Settings,
  orders: Order[],
  now = Date.now(),
) {
  const sold = new Map<string, number>();
  for (const o of orders)
    if (o.status !== "بازگشت وجه")
      sold.set(o.product, (sold.get(o.product) || 0) + 1);
  return flatten(c).map((p) => {
    const q = quote(s, p.id, p.cost, now, p.category);
    return {
      ...p,
      price: String(q.toman),
      rate: String(q.rate),
      stock:
        s.pause || s.off.includes(p.id)
          ? 0
          : Math.max(0, p.stock - (sold.get(p.id) || 0)),
    };
  });
}
export type Item = ReturnType<typeof catalog>[number];
export function discount(
  item: Item,
  code: string,
  offers: Offer[],
  orders: Order[],
  owner = "sandbox",
  now = Date.now(),
) {
  const base = BigInt(item.price);
  const key = code.trim().toUpperCase();
  if (!key) return { due: item.price, off: "0", valid: true };
  const r = offers.find((x) => x.code === key);
  const uses = orders.filter((o) => o.code === key);
  const own = (o: Order) => (o.owner ?? "sandbox") === owner;
  if (
    !r?.active ||
    (r.start && Date.parse(r.start) > now) ||
    (r.end && now >= Date.parse(r.end)) ||
    (r.first && orders.some(own)) ||
    (r.limit && uses.length >= r.limit) ||
    (r.perUser && uses.filter(own).length >= r.perUser) ||
    (r.category && item.category !== r.category) ||
    (r.product && item.group !== r.product) ||
    base < BigInt(r.minimum || 0)
  )
    return { valid: false, due: item.price, off: "0" };
  const amount =
    r.kind === "fixed" ? BigInt(r.value) : (base * units(r.value, 2)) / 10000n;
  const off = [amount, base, BigInt(r.cap || base)].reduce((x, y) =>
    x < y ? x : y,
  );
  return { valid: true, due: String(base - off), off: String(off) };
}
export const DAY = 86400000;
export function subscription(o: Order, days: number, now = Date.now()) {
  const left = Math.max(0, Math.ceil(((o.expires || 0) - now) / DAY));
  return {
    left,
    status:
      o.status === "در انتظار"
        ? "در انتظار"
        : !left
          ? "منقضی"
          : left <= days
            ? "نزدیک انقضا"
            : "فعال",
    progress: Math.min(100, (100 * left) / (o.days || 1)),
  };
}
export type RequestQuote = {
  id: string;
  price: string;
  rate: string;
  expires: number;
  coupon: string;
  due: string;
  operation: string;
  plan: string;
};
export function settle(
  input: RequestQuote,
  c: Catalog,
  s: Settings,
  offers: Offer[],
  orders: Order[],
  balance: bigint,
  now = Date.now(),
): Order {
  const p = catalog(c, s, orders, now).find((x) => x.id === input.id);
  if (
    !p?.stock ||
    input.price !== p.price ||
    input.rate !== p.rate ||
    input.plan !== p.country ||
    !Number.isFinite(input.expires) ||
    input.expires <= now ||
    input.expires > now + 120000
  )
    throw Error("quote");
  const d = discount(p, input.coupon, offers, orders, "sandbox", now);
  if (!d.valid || input.due !== d.due || BigInt(d.due) > balance)
    throw Error("amount");
  const start = orders
    .filter((o) => o.product === p.id && o.status !== "بازگشت وجه")
    .reduce((n, o) => Math.max(n, o.expires || 0), now);
  return {
    id: input.operation,
    product: p.id,
    group: p.group,
    title: p.name,
    plan: p.country,
    time: now,
    amount: d.due,
    discount: d.off,
    original: p.price,
    rate: p.rate,
    status: "فعال",
    days: p.days,
    start,
    expires: p.days ? start + p.days * DAY : undefined,
    code: input.coupon.trim().toUpperCase(),
    instructions: c.goods.find((g) => g.id === p.group)?.instructions,
  };
}
export type Commission = {
  ref: string;
  amount: string;
  status: "تأیید شده" | "در انتظار";
  time: number;
};
export function commissionTotal(
  rows: Commission[],
  status?: Commission["status"],
) {
  return rows
    .filter((r) => !status || r.status === status)
    .reduce((n, r) => n + BigInt(r.amount), 0n);
}
