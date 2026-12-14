import { useState } from "react";
import { Plus, ArrowUp, ArrowDown } from "lucide-react";
import {
  type Catalog,
  type Good,
  type Offer,
  type Plan,
  flatten,
} from "./commerce";
import { fa, useSaved } from "./ui";
import { fixture, offers } from "./fixtures";
import { units } from "./pricing";

function plan(id: string): Plan {
  return { id, stock: 0, title: "پایه", days: 30, cost: "1.00" };
}
function blank(category: string): Good {
  const id = "goods/" + crypto.randomUUID();
  return {
    id,
    title: "",
    description: "",
    category,
    active: false,
    logo: "",
    features: "",
    delivery: "ثبت آزمایشی",
    warranty: "بدون ضمانت تجاری",
    conditions: "صرفاً برای آزمایش",
    faq: "",
    instructions: "",
    plans: [plan(id)],
  };
}
const labels = {
  title: "عنوان محصول",
  description: "توضیحات",
  features: "ویژگی‌ها",
  delivery: "تحویل",
  warranty: "ضمانت",
  conditions: "شرایط خرید",
  instructions: "راهنمای پس از خرید",
  faq: "پرسش‌های متداول",
};
export function Categories() {
  const [c, save] = useSaved("catalog", fixture);
  const [text, set] = useState("");
  const [selected, choose] = useState("");
  function move(i: number, d: number) {
    const categories = [...c.categories];
    categories.splice(i + d, 0, ...categories.splice(i, 1));
    save({ ...c, categories });
  }
  return (
    <>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          const title = text.trim();
          if (!title) return;
          save({
            ...c,
            categories: selected
              ? c.categories.map((x) =>
                  x.id === selected ? { ...x, title } : x,
                )
              : [
                  ...c.categories,
                  { title, id: crypto.randomUUID(), hidden: false },
                ],
          });
          choose("");
          set("");
        }}
      >
        <label>
          نام دسته
          <input
            value={text}
            required
            maxLength={40}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <button className="primary">
          {selected ? "ذخیره دسته" : "افزودن دسته"}
        </button>
      </form>
      {c.categories.map((v, i) => (
        <div className="row wrap" key={v.id}>
          <b>{v.title}</b>
          <button
            onClick={() => {
              choose(v.id);
              set(v.title);
              scrollTo(0, 0);
            }}
          >
            ویرایش
          </button>
          <button
            onClick={() =>
              save({
                ...c,
                categories: c.categories.map((x) =>
                  x.id === v.id ? { ...v, hidden: !v.hidden } : x,
                ),
              })
            }
          >
            {v.hidden ? "نمایش" : "پنهان کردن"}
          </button>
          <button aria-label="بالا" disabled={!i} onClick={() => move(i, -1)}>
            <ArrowUp />
          </button>
          <button
            aria-label="پایین"
            disabled={i === c.categories.length - 1}
            onClick={() => move(i, 1)}
          >
            <ArrowDown />
          </button>
        </div>
      ))}
    </>
  );
}
export function CatalogEditor() {
  const [c, save] = useSaved("catalog", fixture);
  const [edit, set] = useState<Good>();
  const [query, search] = useState("");
  const [error, fail] = useState("");
  const categories = c.categories.filter((x) => x.id !== "numbers");
  function update(g: Good) {
    save({ ...c, goods: [g, ...c.goods.filter((v) => v.id !== g.id)] });
    set(undefined);
  }
  if (!edit)
    return (
      <section className="panel">
        <h2>محصولات و طرح‌ها</h2>
        <button
          className="primary"
          onClick={() => set(blank(categories[0].id))}
        >
          <Plus />
          محصول جدید
        </button>
        <input
          placeholder="جستجوی عنوان"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {c.goods
          .filter((g) => g.title.includes(query))
          .map((g) => (
            <div className="row wrap" key={g.id}>
              <b>
                {g.title} · {fa(g.plans.length)} طرح
              </b>
              <button onClick={() => set(g)}>ویرایش محصول</button>
              <button
                onClick={() => {
                  if (!g.active || confirm("محصول بایگانی شود؟"))
                    update({ ...g, active: !g.active });
                }}
              >
                {g.active ? "بایگانی" : "فعال کردن"}
              </button>
            </div>
          ))}
      </section>
    );
  function patch(id: string, data: Partial<Plan>) {
    if (edit)
      set({
        ...edit,
        plans: edit.plans.map((p) => (p.id === id ? { ...p, ...data } : p)),
      });
  }
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          if (
            !edit.title.trim() ||
            edit.plans.some((p) => !p.title.trim() || !units(p.cost))
          )
            throw Error();
          update(edit);
          fail("");
        } catch {
          fail("عنوان و بهای طرح را بررسی کنید");
        }
      }}
    >
      <div className="fields">
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              value={edit[k]}
              required={["title", "conditions", "description"].includes(k)}
              onChange={(e) => set({ ...edit, [k]: e.target.value })}
            />
          </label>
        ))}
        <label>
          دسته محصول
          <select
            value={edit.category}
            onChange={(e) => set({ ...edit, category: e.target.value })}
          >
            {categories.map((x) => (
              <option value={x.id} key={x.id}>
                {x.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          نشان PNG، JPEG یا WebP تا ۹۶ کیلوبایت
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (
                f.size > 98304 ||
                !["image/png", "image/jpeg", "image/webp"].includes(f.type)
              )
                return fail("تصویر مجاز نیست");
              const reader = new FileReader();
              reader.onload = () => {
                set((g) => g && { ...g, logo: String(reader.result) });
                fail("");
              };
              reader.readAsDataURL(f);
            }}
          />
        </label>
        {edit.logo && <img src={edit.logo} className="logo" />}
        <label>
          <input
            type="checkbox"
            checked={edit.active}
            onChange={(e) => set({ ...edit, active: e.target.checked })}
          />
          فعال در فروشگاه
        </label>
      </div>
      {edit.plans.map((p) => (
        <section key={p.id} className="panel fields">
          <label>
            نام طرح
            <input
              required
              value={p.title}
              onChange={(e) => patch(p.id, { title: e.target.value })}
            />
          </label>
          <label>
            روز (صفر برای دائمی)
            <input
              type="number"
              required
              min={0}
              max={36500}
              value={p.days}
              onChange={(e) => patch(p.id, { days: +e.target.value })}
            />
          </label>
          <label>
            بهای پایه USD
            <input
              required
              value={p.cost}
              onChange={(e) => patch(p.id, { cost: e.target.value })}
            />
          </label>
          <label>
            ظرفیت کل
            <input
              type="number"
              required
              min={0}
              max={99999999}
              value={p.stock}
              onChange={(e) => patch(p.id, { stock: +e.target.value })}
            />
          </label>
        </section>
      ))}
      <button
        type="button"
        onClick={() =>
          set({
            ...edit,
            plans: [...edit.plans, plan(edit.id + "-" + crypto.randomUUID())],
          })
        }
      >
        افزودن طرح
      </button>
      <p>قیمت نهایی و جایگزین دستی هزینه در بخش قیمت‌گذاری تنظیم می‌شود.</p>
      <output>{error}</output>
      <div className="actions">
        <button className="primary">ذخیره محصول</button>
        <button type="button" onClick={() => set(undefined)}>
          انصراف
        </button>
      </div>
    </form>
  );
}
export function Inventory() {
  const [c, save] = useSaved("catalog", fixture);
  const [q, search] = useState("");
  const [page, move] = useState(0);
  const list = flatten(c, true).filter((p) => (p.name + p.country).includes(q));
  function stock(id: string, value: number) {
    const next: Catalog = {
      ...c,
      numbers: c.numbers.map((p) => (p.id === id ? { ...p, stock: value } : p)),
      goods: c.goods.map((g) => ({
        ...g,
        plans: g.plans.map((p) => (p.id === id ? { ...p, stock: value } : p)),
      })),
    };
    save(next);
  }
  return (
    <>
      <input
        placeholder="جستجوی موجودی"
        onChange={(e) => {
          search(e.target.value);
          move(0);
        }}
      />
      {list.slice(page * 8, page * 8 + 8).map((p) => (
        <form
          key={p.id}
          className="row wrap"
          onSubmit={(e) => {
            e.preventDefault();
            stock(p.id, Number(new FormData(e.currentTarget).get("qty")));
          }}
        >
          <label>
            {p.name} · {p.country} · ظرفیت کل
            <input
              name="qty"
              type="number"
              min="0"
              required
              max="99999999"
              defaultValue={p.stock}
            />
          </label>
          <button>ثبت ظرفیت</button>
        </form>
      ))}
      {!list.length && <p>محصولی پیدا نشد.</p>}
      <div className="actions">
        <button disabled={!page} onClick={() => move(page - 1)}>
          قبلی
        </button>
        <button
          disabled={(page + 1) * 8 >= list.length}
          onClick={() => move(page + 1)}
        >
          بعدی
        </button>
      </div>
    </>
  );
}
const empty: Offer = {
  code: "",
  kind: "percent",
  value: "",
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
};
export function Discounts() {
  const [c] = useSaved("catalog", fixture),
    [rules, save] = useSaved("offers", offers);
  const [r, set] = useState(empty),
    [msg, say] = useState("");
  return (
    <>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          if (
            !/^\d{1,12}(\.\d{1,2})?$/.test(r.value) ||
            [r.cap, r.minimum].some((x) => x && !/^\d{1,12}$/.test(x)) ||
            (r.kind === "fixed" && r.value.includes("."))
          )
            return say("مقدار نامعتبر");
          if (r.end && r.start && r.end <= r.start)
            return say("زمان پایان باید بعد از شروع باشد");
          if (
            rules.some((x) => x.code === r.code) &&
            !confirm("کد موجود به‌روزرسانی شود؟")
          )
            return;
          save([r, ...rules.filter((x) => x.code !== r.code)]);
          set(empty);
          say("کد ثبت شد");
        }}
      >
        <h2>کد تخفیف</h2>
        <div className="fields">
          <label>
            کد
            <input
              required
              dir="ltr"
              pattern="[A-Z0-9_]{2,32}"
              value={r.code}
              onChange={(e) =>
                set({ ...r, code: e.target.value.toUpperCase() })
              }
            />
          </label>
          <label>
            نوع تخفیف
            <select
              value={r.kind}
              onChange={(e) =>
                set({ ...r, kind: e.target.value as Offer["kind"] })
              }
            >
              <option value="percent">درصدی</option>
              <option value="fixed">مبلغ تومانی</option>
            </select>
          </label>
          <label>
            مقدار
            <input
              required
              type="number"
              min={r.kind === "percent" ? 0.01 : 1}
              max={r.kind === "percent" ? 100 : 999999999999}
              step={r.kind === "percent" ? 0.01 : 1}
              value={r.value}
              onChange={(e) => set({ ...r, value: e.target.value })}
            />
          </label>
          {(
            ["cap", "minimum", "limit", "perUser", "start", "end"] as const
          ).map((k, i) => (
            <label key={k}>
              {
                [
                  "سقف تومان",
                  "حداقل خرید تومان",
                  "حد کل (۰ نامحدود)",
                  "حد هر نفر (۰ نامحدود)",
                  "شروع",
                  "انقضا",
                ][i]
              }
              <input
                type={i > 3 ? "datetime-local" : "number"}
                min={i > 3 ? undefined : i === 0 ? 1 : 0}
                max={i > 3 ? undefined : 999999999999}
                value={r[k]}
                onChange={(e) =>
                  set({
                    ...r,
                    [k]: i === 2 || i === 3 ? +e.target.value : e.target.value,
                  })
                }
              />
            </label>
          ))}
          <label>
            دسته
            <select
              value={r.category}
              onChange={(e) =>
                set({ ...r, category: e.target.value, product: "" })
              }
            >
              <option value="">همه</option>
              {c.categories.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            محصول
            <select
              value={r.product}
              onChange={(e) => set({ ...r, product: e.target.value })}
            >
              <option value="">همه</option>
              {flatten(c, true)
                .filter((p) => !r.category || p.category === r.category)
                .filter(
                  (p, i, a) => a.findIndex((x) => x.group === p.group) === i,
                )
                .map((p) => (
                  <option value={p.group} key={p.id}>
                    {p.name} {p.prefix ? p.country : ""}
                  </option>
                ))}
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={r.first}
              onChange={(e) => set({ ...r, first: e.target.checked })}
            />
            اولین خرید
          </label>
          <label>
            <input
              type="checkbox"
              checked={r.active}
              onChange={(e) => set({ ...r, active: e.target.checked })}
            />
            فعال
          </label>
        </div>
        <button className="primary">ذخیره کد</button>
        <output>{msg}</output>
      </form>
      {rules.map((x) => (
        <button
          className="row"
          key={x.code}
          onClick={() => {
            set(x);
            scrollTo(0, 0);
          }}
        >
          {x.code} · {x.active ? "فعال" : "غیرفعال"} · ویرایش
        </button>
      ))}
    </>
  );
}
