import { flatten } from "./commerce";
import { fixture } from "./fixtures";
import {
  CatalogEditor,
  Categories,
  Inventory,
  Discounts,
} from "./CatalogAdmin";
import { Tickets, Subscriptions, Affiliate } from "./Services";
import { startingBalance, type Credit } from "./storage";
import { useState } from "react";
import {
  Menu,
  LayoutDashboard,
  Users,
  Wallet,
  Receipt,
  ShoppingBag,
  Layers,
  Flag,
  Package,
  ChartNoAxesColumn,
  Coins,
  Truck,
  CreditCard,
  Undo,
  Percent,
  Bell,
  Headset,
  ChartLine,
  Settings,
  History,
  Folder,
  CalendarDays,
  Boxes,
  Handshake,
} from "lucide-react";
import { cost, settings, names, countries, type Order } from "./provider";
import { quote, usd, type Settings as Config, type Rule } from "./pricing";
import { fa, date, money, useSaved } from "./ui";
function percent(value: bigint, base: bigint) {
  const n = ((value < 0n ? -value : value) * 10000n) / base;
  return (
    (value < 0n ? "−" : "") +
    fa(n / 100n) +
    "٫" +
    String(n % 100n)
      .padStart(2, "0")
      .replace(/\d/g, (n) => "۰۱۲۳۴۵۶۷۸۹"[+n])
  );
}
const titles =
  "داشبورد|مدیریت کاربران|مدیریت کیف پول|تراکنش‌ها|سفارش‌ها|مدیریت سرویس‌ها|مدیریت کشورها|مدیریت محصولات|قیمت‌گذاری و سود|مدیریت نرخ ارز|تأمین‌کنندگان|پرداخت‌ها|بازگشت وجه|تخفیف‌ها|اطلاعیه‌ها|پشتیبانی|گزارش‌ها|تنظیمات|تاریخچه فعالیت‌ها|دسته‌بندی‌ها|اشتراک‌ها|موجودی محصولات|همکاری در فروش".split(
    "|",
  );
const icons = [
  LayoutDashboard,
  Users,
  Wallet,
  Receipt,
  ShoppingBag,
  Layers,
  Flag,
  Package,
  ChartNoAxesColumn,
  Coins,
  Truck,
  CreditCard,
  Undo,
  Percent,
  Bell,
  Headset,
  ChartLine,
  Settings,
  History,
  Folder,
  CalendarDays,
  Boxes,
  Handshake,
];
const scopes = [
  "فروش ثابت",
  "محصول",
  "سرویس و کشور",
  "سرویس",
  "کشور",
  "عمومی",
  "دسته‌بندی",
];
export default function Admin({ toggle }: { toggle: React.ReactNode }) {
  if (!__STAGING__ && import.meta.env.PROD)
    return <main>دسترسی مدیریت بسته است.</main>;
  return <Console toggle={toggle} />;
}
function Console({ toggle }: { toggle: React.ReactNode }) {
  const [tab, go] = useState(0),
    [closed, collapse] = useState(innerWidth < 800);
  const [s, save] = useSaved("pricing", settings()),
    [logs, log] = useSaved<{ time: number; title: string; state: Config }[]>(
      "log",
      [],
    );
  const [credits] = useSaved<Credit[]>("credits", []);
  const [c] = useSaved("catalog", fixture);
  const products = flatten(c, true);
  const [promo, setPromo] = useSaved("promo", "");
  const [interval, setIntervalMinutes] = useSaved("rateInterval", 60);
  const [orders] = useSaved<Order[]>("orders", []);
  const [note, say] = useState(""),
    [query, search] = useState(""),
    [page, move] = useState(0);
  const [picked, select] = useState<string[]>([]),
    [id, edit] = useState(products[0].id);
  const p = products.find((v) => v.id === id)!;
  const [scope, choose] = useState(1),
    [rule, change] = useState<Rule>(
      s.rules["product:" + p.id] ?? { markup: "25" },
    ),
    [buy, pay] = useState(s.costs[id] || cost(p));
  const [rate, setRate] = useState(s.rate),
    [adjust, setAdjust] = useState(s.adjust),
    [step, setStep] = useState(s.step);
  const [since, from] = useState(""),
    [until, to] = useState("");
  const keys = [
    "fixed:" + id,
    "product:" + id,
    id,
    ...id.split("/"),
    "global",
    "category:" + p.category,
  ];
  const key = keys[scope];
  function load(product: string, index: number) {
    const item = products.find((v) => v.id === product)!;
    if (!item.prefix && [2, 3, 4].includes(index)) index = 1;
    edit(product);
    choose(index);
    pay(s.costs[product] || cost(item));
    change(
      s.rules[
        [
          "fixed:" + product,
          "product:" + product,
          product,
          ...product.split("/"),
          "global",
          "category:" + item.category,
        ][index]
      ] || { markup: "25" },
    );
  }
  const draft = {
    ...s,
    costs: { ...s.costs, [id]: buy },
    rules: { ...s.rules, [key]: rule },
  };
  if (scope === 0 && !rule.fixed) delete draft.rules[key];
  let preview;
  try {
    if (scope === 0 && !rule.fixed) throw Error();
    quote(
      { ...draft, rules: { global: { ...rule, until: undefined } } },
      id,
      buy,
    );
    preview = quote(draft, id, buy, Date.now(), p.category);
  } catch {
    preview = null;
  }
  function commit(next: Config, title: string) {
    try {
      if (
        !/^\d+$/.test(next.rate) ||
        !/^\d+$/.test(next.adjust) ||
        !/^\d+$/.test(next.step)
      )
        throw Error();
      for (const r of Object.values(next.rules))
        quote(
          { ...next, rules: { global: { ...r, until: undefined } } },
          id,
          buy,
        );
      products.forEach((v) =>
        quote(next, v.id, cost(v), Date.now(), v.category),
      );
      save(next);
      log([{ state: next, title, time: Date.now() }, ...logs].slice(0, 100));
      say("✓ ذخیره شد · " + title);
    } catch {
      say("خطا در ذخیره، مقادیر را بررسی کنید");
    }
  }
  const filtered = products.filter((v) => (v.name + v.country).includes(query));
  const report = orders.filter(
    (o) =>
      (!since || o.time >= Date.parse(since)) &&
      (!until || o.time < Date.parse(until) + 86400000),
  );
  const csv = [
    "id,product,irr,rate,status,date",
    ...report.map((o) =>
      [
        o.id,
        o.product,
        o.amount,
        o.rate,
        o.status,
        new Date(o.time).toISOString(),
      ].join(","),
    ),
  ].join("\n");
  const [announcement, publish] = useSaved("announcement", "");
  const [message, write] = useState(announcement);
  const [days, period] = useState(7);
  const points = logs
    .filter(
      (l) => l.title === "نرخ دستی" && Date.now() - l.time < days * 86400000,
    )
    .reverse();
  const rates = points.map(
    (l) => Number(l.state.rate) + Number(l.state.adjust),
  );
  const low = Math.min(...rates),
    range = Math.max(1, Math.max(...rates) - low);
  const rateCard = (
    <section className="panel">
      <div className="rateChart">
        <select
          aria-label="دوره نمودار"
          value={days}
          onChange={(e) => period(+e.target.value)}
        >
          <option value={1}>روزانه</option>
          <option value={7}>هفتگی</option>
          <option value={30}>ماهانه</option>
        </select>
        {rates.length > 1 ? (
          <svg role="img" aria-label="نرخ‌ها به ترتیب ثبت" viewBox="0 0 300 80">
            <polyline
              stroke="currentColor"
              strokeWidth="3"
              fill="none"
              points={rates
                .map((v, i) =>
                  [
                    (i * 296) / (rates.length - 1) + 2,
                    74 - (68 * (v - low)) / range,
                  ].join(","),
                )
                .join(" ")}
            />
          </svg>
        ) : (
          <small>سابقه کافی برای نمودار نیست</small>
        )}
      </div>
      نرخ دستی دلار · ریال برای یک دلار
      <h1>{money(BigInt(s.rate) + BigInt(s.adjust))}</h1>
      <small>
        {s.updated ? date(s.updated) : "نرخ نمونه"}{" "}
        {Date.now() - s.updated > 3600000 && " · نیازمند به‌روزرسانی"}{" "}
        {s.pause && " · فروش متوقف"}
      </small>
    </section>
  );
  const history = (
    <>
      {logs.map((l) => (
        <details className="panel" key={l.time}>
          <summary>
            {date(l.time)} · {l.title}
          </summary>
          {money(l.state.rate)}
          <pre dir="ltr">{JSON.stringify(l.state, null, 2)}</pre>
        </details>
      ))}
      {!logs.length && <p>تغییری ثبت نشده است.</p>}
    </>
  );
  const table = (
    <section className="panel">
      <input
        placeholder="جستجوی محصول یا کشور"
        value={query}
        onChange={(e) => {
          search(e.target.value);
          move(0);
        }}
      />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "انتخاب",
                "محصول",
                "خرید $",
                "سود ٪",
                "فروش $",
                "ریال",
                "سود $",
                "موجودی",
                "فعال",
                "ویرایش",
              ].map((v) => (
                <th key={v}>{v}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(page * 6, page * 6 + 6).map((v) => {
              const q = quote(s, v.id, cost(v), Date.now(), v.category),
                r = s.rules[q.key];
              return (
                <tr key={v.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={v.name + v.country}
                      checked={picked.includes(v.id)}
                      onChange={(e) =>
                        select(
                          e.target.checked
                            ? [...picked, v.id]
                            : picked.filter((x) => x !== v.id),
                        )
                      }
                    />
                  </td>
                  <td>
                    {v.name} · {v.country}
                  </td>
                  <td>{s.costs[v.id] || cost(v)}</td>
                  <td>{r.fixed ? "ثابت" : r.markup}</td>
                  <td>{usd(q.sale)}</td>
                  <td>{fa(q.irr)}</td>
                  <td dir="ltr">{usd(q.profit)}</td>
                  <td>{fa(v.stock)}</td>
                  <td>
                    <input
                      type="checkbox"
                      aria-label="فعال"
                      checked={!s.off.includes(v.id)}
                      onChange={(e) =>
                        commit(
                          {
                            ...s,
                            off: e.target.checked
                              ? s.off.filter((x) => x !== v.id)
                              : [...s.off, v.id],
                          },
                          v.name + v.country,
                        )
                      }
                    />
                  </td>
                  <td>
                    <button
                      onClick={() => {
                        load(v.id, r.fixed ? 0 : 1);
                        go(8);
                        scrollTo(0, 0);
                      }}
                    >
                      ویرایش
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="tabs">
        <button disabled={!page} onClick={() => move(page - 1)}>
          قبلی
        </button>
        {fa(page + 1)}
        <button
          disabled={(page + 1) * 6 >= filtered.length}
          onClick={() => move(page + 1)}
        >
          بعدی
        </button>
        <button
          disabled={!picked.length}
          onClick={() => {
            const value = prompt("درصد سود گروهی");
            if (
              !value ||
              !/^\d{1,4}(\.\d{1,2})?$/.test(value) ||
              !confirm(
                "اعمال " +
                  value +
                  "٪ برای " +
                  picked.length +
                  " محصول؟ فروش ثابت اولویت دارد.",
              )
            )
              return;
            const rules = { ...s.rules };
            picked.forEach((k) => (rules["product:" + k] = { markup: value }));
            commit({ ...s, rules }, "ویرایش گروهی");
            select([]);
          }}
        >
          سود گروهی ({fa(picked.length)})
        </button>
      </div>
    </section>
  );
  return (
    <div className={"admin " + (closed ? "closed" : "")}>
      <aside>
        <button aria-label="منو" onClick={() => collapse(!closed)}>
          <Menu />
          {!closed && "MDLN"}
        </button>
        {titles.map((v, i) => {
          const Icon = icons[i];
          return (
            <button
              aria-label={v}
              title={v}
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => {
                go(i);
                say("");
                if (innerWidth < 800) collapse(true);
                scrollTo(0, 0);
              }}
            >
              <Icon size={20} />
              {!closed && v}
            </button>
          );
        })}
      </aside>
      <section className="workspace">
        <header>
          <h1>{titles[tab]}</h1>
          {toggle}
        </header>
        <div className="demo">مدیریت آزمایشی · فقط همین مرورگر</div>
        <output role="status">{note}</output>

        {tab === 19 && <Categories />}
        {tab === 20 && <Subscriptions orders={orders} admin />}
        {tab === 21 && <Inventory />}
        {tab === 22 && <Affiliate admin />}
        {tab === 13 && <Discounts />}
        {[0, 8, 9].includes(tab) && rateCard}
        {tab === 0 && (
          <>
            <div className="metrics">
              {[
                "کاربر آزمایشی",
                "سفارش‌ها",
                "محصولات",
                "سرویس‌ها",
                "کشورها",
                "سفارش تکمیل‌شده",
              ].map((v, i) => {
                const Icon = icons[[1, 4, 7, 5, 6, 3][i]];
                return (
                  <button
                    className="panel"
                    key={v}
                    onClick={() => go([1, 4, 7, 5, 6, 4][i])}
                  >
                    <Icon />
                    {v}
                    <h1>
                      {fa(
                        [
                          1,
                          orders.length,
                          products.length,
                          names.length,
                          countries.length,
                          0,
                        ][i],
                      )}
                    </h1>
                  </button>
                );
              })}
            </div>
            <button className="primary" onClick={() => go(8)}>
              مدیریت قیمت‌ها
            </button>
            <h2>تاریخچه فعالیت‌ها</h2>
            {history}
          </>
        )}
        {tab === 8 && (
          <>
            <article className="hero">
              قیمت فروش · {p.name} · {p.country}
              <strong>{preview ? money(preview.irr) : "ورودی نامعتبر"}</strong>
              {preview && (
                <>
                  قانون فعال · {scopes[keys.indexOf(preview.key)]} ·{" "}
                  {c.categories.find((x) => x.id === p.category)?.title}
                  <small>
                    افزایش روی هزینه{" "}
                    {percent(preview.profit, preview.sale - preview.profit)}٪ ·
                    حاشیه سود از فروش {percent(preview.profit, preview.sale)}٪
                  </small>
                  <small>
                    فروش <bdi>${usd(preview.sale)} USD</bdi> · سود{" "}
                    <bdi>${usd(preview.profit)} USD</bdi> ·{" "}
                    {money(preview.gain)}
                  </small>
                  {preview.profit < 0n && "هشدار فروش زیر قیمت خرید"}
                </>
              )}
            </article>
            <form
              className="panel"
              onSubmit={(e) => {
                e.preventDefault();
                if (preview)
                  commit(
                    draft,
                    p.name + " " + p.country + " · " + scopes[scope],
                  );
              }}
            >
              <div className="fields">
                <label>
                  محصول
                  <select
                    value={id}
                    onChange={(e) => load(e.target.value, scope)}
                  >
                    {products.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} · {v.country}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  قانون
                  <select
                    value={scope}
                    onChange={(e) => load(id, +e.target.value)}
                  >
                    {scopes.map((v, i) =>
                      !p.prefix && [2, 3, 4].includes(i) ? null : (
                        <option key={v} value={i}>
                          {v}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <label>
                  خرید USD
                  <input
                    dir="ltr"
                    value={buy}
                    onChange={(e) => pay(e.target.value)}
                  />
                </label>
                {(scope === 0
                  ? (["fixed"] as const)
                  : (["markup", "extra", "min"] as const)
                ).map((k) => (
                  <label key={k}>
                    {
                      {
                        markup: "درصد سود",
                        extra: "افزوده USD",
                        min: "حداقل سود USD",
                        fixed: "فروش ثابت USD",
                      }[k]
                    }
                    <input
                      dir="ltr"
                      value={rule[k] || ""}
                      onChange={(e) => change({ ...rule, [k]: e.target.value })}
                    />
                  </label>
                ))}
                {scope !== 5 && (
                  <label>
                    پایان پیشنهاد
                    <input
                      type="datetime-local"
                      min={new Date(
                        Date.now() - new Date().getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 16)}
                      value={
                        rule.until
                          ? new Date(
                              rule.until -
                                new Date(rule.until).getTimezoneOffset() *
                                  60000,
                            )
                              .toISOString()
                              .slice(0, 16)
                          : ""
                      }
                      onChange={(e) =>
                        change({
                          ...rule,
                          until: Date.parse(e.target.value) || undefined,
                        })
                      }
                    />
                  </label>
                )}
              </div>
              <div className="tabs">
                <button className="primary" disabled={!preview}>
                  ذخیره
                </button>
                {scope !== 5 && (
                  <button
                    type="button"
                    onClick={() => {
                      const rules = { ...s.rules };
                      delete rules[key];
                      commit({ ...s, rules }, "حذف قانون");
                      change({ markup: "25" });
                    }}
                  >
                    حذف قانون
                  </button>
                )}
              </div>
            </form>
          </>
        )}
        {[7, 8].includes(tab) && table}
        {tab === 7 && <CatalogEditor />}
        {tab === 9 && (
          <>
            <div className="panel fields">
              <label>
                نرخ دلار به ریال
                <input
                  dir="ltr"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                />
              </label>
              <label>
                افزایش نرخ (ریال)
                <input
                  value={adjust}
                  onChange={(e) => setAdjust(e.target.value)}
                />
              </label>
              <label>
                گام گرد کردن
                <input value={step} onChange={(e) => setStep(e.target.value)} />
              </label>
              <button
                className="primary"
                onClick={() =>
                  commit(
                    { ...s, rate, step, adjust, updated: Date.now() },
                    "نرخ دستی",
                  )
                }
              >
                ذخیره نرخ
              </button>
              <button
                onClick={() => commit({ ...s, pause: !s.pause }, "وضعیت فروش")}
              >
                {s.pause ? "ادامه فروش" : "توقف فوری فروش"}
              </button>
            </div>
            {history}
          </>
        )}
        {tab === 18 && history}
        {tab === 1 && (
          <div className="panel">
            مانی · حساب آزمایشی ۰۰۱ · {fa(orders.length)} سفارش
          </div>
        )}
        {tab === 2 && (
          <div className="panel">
            مانده آزمایشی ·{" "}
            {money(
              orders.reduce(
                (b, o) => b - BigInt(o.amount),
                startingBalance(credits),
              ),
            )}
          </div>
        )}
        {[1, 2, 3, 4, 16].includes(tab) && (
          <>
            <div className="actions">
              <label>
                از تاریخ
                <input
                  type="date"
                  value={since}
                  onChange={(e) => from(e.target.value)}
                />
              </label>
              <label>
                تا تاریخ
                <input
                  type="date"
                  value={until}
                  onChange={(e) => to(e.target.value)}
                />
              </label>
            </div>
            <a
              download="orders.csv"
              href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
            >
              دریافت CSV سفارش‌ها
            </a>
            {tab === 16 && (
              <section className="panel">
                <h2>ارزش سفارش‌ها (درآمد قطعی نیست)</h2>
                {[...new Set(report.map((o) => o.product))].map((key) => {
                  const v = products.find((p) => p.id === key);
                  return (
                    <p key={key}>
                      {v?.name} · {v?.country} ·{" "}
                      {money(
                        report
                          .filter((o) => o.product === key)
                          .reduce((sum, o) => sum + BigInt(o.amount), 0n),
                      )}
                    </p>
                  );
                })}
              </section>
            )}
            {report.map((o) => (
              <div key={o.id} className="panel">
                {date(o.time)} · {o.product} · {money(o.amount)} · {o.status}
              </div>
            ))}
            {!report.length && <p>سفارشی در این بازه ثبت نشده است.</p>}
          </>
        )}
        {[5, 6].includes(tab) &&
          (tab === 5 ? names : countries).map((v) => (
            <div key={v} className="panel">
              {v}
            </div>
          ))}
        {tab === 14 && (
          <section className="panel">
            <label>
              اطلاعیه خانه
              <input
                maxLength={180}
                value={message}
                onChange={(e) => write(e.target.value)}
              />
            </label>
            <button
              className="primary"
              onClick={() => {
                publish(message);
                say("اطلاعیه محلی ذخیره شد");
              }}
            >
              ذخیره
            </button>
          </section>
        )}
        {tab === 10 && (
          <section className="panel">
            تأمین‌کننده محلی · {fa(products.length)} محصول آزمایشی
            <button onClick={() => go(7)}>مشاهده محصولات</button>
          </section>
        )}
        {[2, 3, 11].includes(tab) && (
          <>
            <h2>شارژهای آزمایشی</h2>
            {credits.length ? (
              credits.map((c) => (
                <div className="row" key={c.time}>
                  {date(c.time)} · {money(c.amount)}
                </div>
              ))
            ) : (
              <p>شارژی ثبت نشده است.</p>
            )}
          </>
        )}
        {tab === 12 && (
          <section className="panel">
            هیچ بازگشت وجهی ثبت نشده است.
            <button onClick={() => go(4)}>مشاهده سفارش‌ها</button>
          </section>
        )}
        {tab === 15 && <Tickets admin orders={orders} />}
        {tab === 14 && (
          <section className="panel">
            <label>
              پیام پیشنهاد ویژه
              <input value={promo} onChange={(e) => setPromo(e.target.value)} />
            </label>
          </section>
        )}
        {tab === 9 && (
          <section className="panel">
            <h2>دریافت خودکار نرخ</h2>تا تأیید منبع نرخ ریالی غیرفعال است.
            <label>
              فاصله بررسی (دقیقه)
              <select
                value={interval}
                onChange={(e) => setIntervalMinutes(+e.target.value)}
              >
                {[15, 30, 60, 120].map((n) => (
                  <option key={n} value={n}>
                    {fa(n)}
                  </option>
                ))}
              </select>
            </label>
          </section>
        )}
        {tab === 17 && (
          <section className="panel">
            حالت آزمایشی · ذخیره محلی
            <button onClick={() => go(9)}>تنظیم نرخ و فروش</button>
            <a href="/">بازگشت به فروشگاه</a>
          </section>
        )}
      </section>
    </div>
  );
}
