/** Illustrative availability and prices in toman. No supplier calls or purchasing. */
export const numberServices = [
  { id: "telegram", name: "تلگرام", icon: "Telegram.svg" },
  { id: "whatsapp", name: "واتساپ", icon: "Whatsapp.svg" },
  { id: "gmail", name: "جیمیل", icon: "Gmail.svg" },
  { id: "instagram", name: "اینستاگرام", icon: "Instagram.svg" },
  { id: "openai", name: "OpenAI", icon: "Openai.svg" },
  { id: "web", name: "وب‌سایت‌ها", icon: null },
] as const;

const countries = [
  { code: "US", name: "آمریکا", dial: "1", stock: 31, price: 69000 },
  { code: "GB", name: "انگلستان", dial: "44", stock: 25, price: 48990 },
  { code: "DE", name: "آلمان", dial: "49", stock: 19, price: 39000 },
  { code: "FR", name: "فرانسه", dial: "33", stock: 13, price: 60750 },
  { code: "CA", name: "کانادا", dial: "1", stock: 7, price: 78930 },
  { code: "NL", name: "هلند", dial: "31", stock: 1, price: 73500 },
] as const;

export const rentalMinutes = 30;
export const sampleNumbers = numberServices.flatMap((service, index) =>
  countries.map((country) => ({
    ...country,
    id: service.id + ":" + country.code,
    service,
    flag: String.fromCodePoint(
      ...Array.from(country.code, (letter) => letter.charCodeAt(0) + 127397),
    ),
    stock: (country.stock + index * 7) % 37,
    price: country.price + index * 4500,
  })),
);

export type SampleNumber = (typeof sampleNumbers)[number];

export function searchKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[۰-۹٠-٩]/g, (digit) =>
      String("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩".indexOf(digit) % 10),
    )
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/‌/g, "")
    .replace(/\s+/g, " ");
}
