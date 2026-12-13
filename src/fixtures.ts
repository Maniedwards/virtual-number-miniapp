import type { Catalog, Offer } from "./commerce.ts";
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

export const fixture: Catalog = {
  categories: ["شماره مجازی", "هوش مصنوعی", "محصولات دیجیتال"].map(
    (title, i) => ({
      id: ["numbers", "ai", "digital"][i],
      title,
      hidden: false,
    }),
  ),
  goods: demos.map(([id, title, cost], i) => ({
    id,
    category: id.split("/")[0],
    title,
    description: "محیط تمرینی برای بررسی خرید و مدیریت اشتراک",
    features: "دسترسی نمایشی و امکان تمدید",
    delivery: "ثبت فوری آزمایشی",
    warranty: "فاقد ضمانت تجاری",
    conditions: "هیچ سرویس خارجی فعال نمی‌شود",
    faq: "آیا حساب واقعی لازم است؟ خیر.",
    instructions: "پس از خرید، اشتراک‌های من را بررسی کنید.",
    logo: "",
    active: true,
    plans: [
      { id, title: "پایه", days: 30, cost, stock: 10 },
      ...(i === 0
        ? [{ id: id + "-90", title: "فصل", days: 90, cost: "3.00", stock: 5 }]
        : []),
    ],
  })),
  numbers: numbers.map((p) => ({
    ...p,
    category: "numbers",
    group: p.id,
    days: 0,
    cost: "0." + String([3680, 2613, 2080, 3240, 4210, 3920][p.j] + p.i * 240),
  })),
};
export const offers: Offer[] = [
  {
    code: "MDLN10",
    kind: "percent",
    value: "10",
    active: true,
    cap: "",
    minimum: "",
    start: "",
    end: "",
    limit: 0,
    perUser: 0,
    category: "",
    product: "",
    first: false,
  },
];
