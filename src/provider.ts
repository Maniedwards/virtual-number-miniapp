import { read } from "./storage";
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
const numbers = names.flatMap((name, i) =>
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
const demos = [
  ["ai/chat", "دستیار گفتگو", "1.20"],
  ["ai/image", "استودیو تصویر", "2.50"],
  ["ai/video", "ساخت ویدیو", "3.20"],
  ["digital/cloud", "فضای ابری", "0.75"],
  ["digital/editor", "ویرایشگر حرفه‌ای", "1.15"],
  ["digital/design", "ابزار طراحی", "1.90"],
];
export const products = numbers.concat(demos.map(([id, name], index) => ({
  id, name, i: id.startsWith("ai/") ? 6 : 7, j: index,
  country: "اشتراک ۳۰ روزه", prefix: "", flag: "", stock: 10,
  popularity: 0, duration: "۳۰ روز",
})));
export function discounted(price: string, coupon: string) {
  const code = coupon.trim().toUpperCase();
  if (!code) return price;
  if (code !== "MDLN10") throw Error("کد تخفیف معتبر نیست");
  return String(BigInt(price) - BigInt(price) / 10n);
}
export function cost(p: (typeof products)[number]) {
  if (p.i >= 6) return demos[p.j][2];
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
    coupon?: string,
  ): Promise<Order>;
}
export function settings(): Settings {
  return read("pricing", initial);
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
  async reserve(id, price, rate, expires, coupon = "") {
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
      amount: discounted(price, coupon),
      rate,
      status: "فعال",
    };
  },
};
