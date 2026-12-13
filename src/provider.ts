import { quote, initial, type Settings } from "./pricing";
export const names = [
  "تلگرام",
  "واتساپ",
  "جیمیل",
  "اینستاگرام",
  "OpenAI",
  "وب‌سایت‌ها",
];
export const countries = [
  "آمریکا",
  "انگلستان",
  "آلمان",
  "فرانسه",
  "کانادا",
  "هلند",
];
export const products = names.flatMap((name, i) =>
  countries.map((country, j) => ({
    id: "s" + i + "/c" + j,
    name,
    country,
    i,
    j,
    prefix: ["1", "44", "49", "33", "1", "31"][j],
    flag: ["🇺🇸", "🇬🇧", "🇩🇪", "🇫🇷", "🇨🇦", "🇳🇱"][j],
    stock: (31 + i * 7 - j * 6) % 37,
    popularity: (11 * i + 17 * j) % 31,
    duration: "۳۰ دقیقه",
  })),
);
export function cost(p: (typeof products)[number]) {
  return "0." + String([3680, 2613, 2080, 3240, 4210, 3920][p.j] + p.i * 240);
}
export type Order = {
  id: string;
  product: string;
  time: number;
  amount: string;
  rate: string;
  status: string;
};
export interface Provider {
  catalog(): Promise<ReturnType<typeof sandboxCatalog>>;
  reserve(
    id: string,
    price: string,
    rate: string,
    expires: number,
  ): Promise<Order>;
}
export function settings(): Settings {
  return JSON.parse(localStorage.getItem("pricing") || "null") ?? initial;
}
function sandboxCatalog() {
  const s = settings();
  return products.map((p) => {
    const q = quote(s, p.id, cost(p));
    return {
      ...p,
      price: String(q.irr),
      rate: String(q.rate),
      stock: s.pause || s.off.includes(p.id) ? 0 : p.stock,
    };
  });
}
export const mock: Provider = {
  async catalog() {
    return sandboxCatalog();
  },
  async reserve(id, price, rate, expires) {
    const p = sandboxCatalog().find((p) => p.id === id);
    if (
      !p?.stock ||
      p.price !== price ||
      p.rate !== rate ||
      expires <= Date.now()
    )
      throw Error("پیشنهاد تغییر کرد یا منقضی شد. دوباره انتخاب کنید.");
    return {
      id: crypto.randomUUID(),
      time: Date.now(),
      product: id,
      amount: price,
      rate,
      status: "فعال",
    };
  },
};
