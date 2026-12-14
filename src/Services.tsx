import { sandbox, warn } from "./session";
import { useState, useEffect } from "react";
import { Check, Copy, CalendarDays } from "lucide-react";
import { date, fa, money, useSaved } from "./ui";
import {
  subscription,
  commissionTotal,
  type Commission,
  type Item,
  type Order,
  DAY,
} from "./commerce";
import type { Ticket } from "./midline";
import type { Credit } from "./storage";
import { Carousel, Mark, type Browse } from "./Carousel";
export function Details({
  items,
  goods,
  open,
  item,
  review,
}: { item: Item; review: (p: Item) => void } & Browse) {
  const g = goods.find((g) => g.id === item.group);
  const plans = items.filter((p) => p.group === item.group);
  const [id, pick] = useState(item.id);
  const plan = plans.find((p) => p.id === id);
  const related = items.filter(
    (p) => p.category === item.category && p.group !== item.group,
  );
  if (!g || !plan) return <p>این طرح در دسترس نیست.</p>;
  return (
    <>
      <h2>
        <Mark good={g} index={goods.indexOf(g)} />
        {g.title}
      </h2>
      <p>{g.description}</p>
      {g.features && (
        <p className="line">
          <Check />
          {g.features}
        </p>
      )}
      {plans.map((p) => (
        <button
          key={p.id}
          className={"row " + (p.id === id ? "active" : "")}
          aria-pressed={id === p.id}
          onClick={() => pick(p.id)}
        >
          {p.country}
          <b>{p.stock ? money(p.price) : "ناموجود"}</b>
        </button>
      ))}
      <p>
        تحویل · {g.delivery}
        <br />
        ضمانت · {g.warranty}
        <br />
        شرایط · {g.conditions}
      </p>
      {g.faq && (
        <details>
          <summary>پرسش‌های متداول</summary>
          {g.faq}
        </details>
      )}
      <button
        className="primary"
        disabled={!plan.stock}
        onClick={() => review(plan)}
      >
        بررسی خرید · {money(plan.price)}
      </button>
      {!!related.length && (
        <>
          <h2>محصولات مرتبط</h2>
          <Carousel {...{ items: related, goods, open }} />
        </>
      )}
    </>
  );
}
export function Subscriptions({
  orders,
  renew,
  support,
  admin = false,
}: {
  orders: Order[];
  renew?: (o: Order) => void;
  support?: (o: Order) => void;
  admin?: boolean;
}) {
  const [days, remind] = useSaved("reminder", 5);
  const [filter, set] = useState("همه");
  const rows = orders.filter(
    (o) =>
      o.expires &&
      o.status !== "بازگشت وجه" &&
      (filter === "همه" || subscription(o, days).status === filter),
  );
  return (
    <>
      {!admin && (
        <label>
          یادآوری پیش از انقضا (روز)
          <select value={days} onChange={(e) => remind(+e.target.value)}>
            {[1, 3, 5, 7, 14, 30].map((d) => (
              <option key={d} value={d}>
                {fa(d)}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="tabs">
        {["همه", "فعال", "نزدیک انقضا", "منقضی", "در انتظار"].map((s) => (
          <button
            key={s}
            className={s === filter ? "active" : ""}
            onClick={() => set(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {!rows.length && <p>اشتراکی در این وضعیت ندارید.</p>}
      {rows.map((o) => {
        const s = subscription(o, days);
        return (
          <section className="panel" key={o.id}>
            <h2>
              <CalendarDays />
              {o.title}
            </h2>
            <b className="badge" data-status={s.status}>
              {s.status} · {fa(s.left)} روز مانده
            </b>
            <div className="progress">
              <i style={{ width: s.progress + "%" }} />
            </div>
            <small>
              خرید {date(o.time)}
              <br />
              انقضا {date(o.expires!)}
              <br />
              سفارش <bdi>{o.id}</bdi>
            </small>
            <p>{o.instructions}</p>
            {!admin && (
              <div className="actions">
                <button onClick={() => renew?.(o)}>تمدید</button>
                <button onClick={() => support?.(o)}>پشتیبانی</button>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
const states = ["باز", "در انتظار پاسخ", "پاسخ داده شده", "بسته شده"];
export function Tickets({
  orders,
  admin = false,
  order = "",
}: {
  orders: Order[];
  admin?: boolean;
  order?: string;
}) {
  const [threads, save] = useSaved<Ticket[]>("threads", []);
  const [legacy] = useSaved<string[]>("tickets", []);
  const [notes, write] = useState<Record<string, string>>({});
  const [notice, ack] = useState("");
  useEffect(() => {
    if (admin && __STAGING__)
      void sandbox("admin-notes")
        .then((s) => write(s.notes || {}))
        .catch(warn);
  }, [admin]);
  const [id, select] = useState(""),
    [q, search] = useState(""),
    [status, filter] = useState("");
  const [message, set] = useState("");
  const active = threads.find((t) => t.id === id);
  function update(changes: Partial<Ticket>) {
    save(threads.map((t) => (t.id === id ? { ...t, ...changes } : t)));
  }
  const list = threads.filter(
    (t) =>
      (!status || t.status === status) &&
      [t.subject, t.order, t.assigned, ...t.messages.map((m) => m.text)]
        .join(" ")
        .includes(q),
  );
  if (active)
    return (
      <>
        <button
          onClick={() => {
            select("");
            set("");
          }}
        >
          همه تیکت‌ها
        </button>
        <h2>{active.subject}</h2>
        <small>
          {active.category} · {active.status} · {active.order}
        </small>
        {active.messages.map((m) => (
          <p className="panel" key={m.at}>
            <small>
              {m.admin ? "پشتیبان" : "مشتری"} · {date(m.at)}
            </small>
            {m.text}
          </p>
        ))}
        {admin && (
          <>
            <label>
              مسئول
              <select
                value={active.assigned}
                onChange={(e) => update({ assigned: e.target.value })}
              >
                <option value="">بدون مسئول</option>
                <option>فروش</option>
                <option>مالی</option>
              </select>
            </label>
            <label>
              وضعیت
              <select
                value={active.status}
                onChange={(e) => update({ status: e.target.value })}
              >
                {states.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              یادداشت داخلی
              <input
                value={notes[id] || ""}
                onChange={(e) => {
                  ack("");
                  write({ ...notes, [id]: e.target.value });
                }}
              />
            </label>
            <button
              onClick={async () => {
                try {
                  if (__STAGING__) await sandbox("admin-notes", { notes });
                  ack("یادداشت ذخیره شد");
                } catch {
                  warn();
                }
              }}
            >
              ثبت یادداشت
            </button>
            <output>{notice}</output>
          </>
        )}
        {active.status !== states[3] && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!message.trim()) return;
              update({
                messages: [
                  ...active.messages,
                  { text: message.trim(), at: Date.now(), admin },
                ],
                status: admin ? states[2] : states[1],
              });
              set("");
            }}
          >
            <label>
              پاسخ
              <input
                required
                value={message}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <button className="primary">ارسال پاسخ</button>
          </form>
        )}
        <button
          onClick={() =>
            update({
              status: active.status === states[3] ? states[0] : states[3],
            })
          }
        >
          {active.status === states[3] ? "بازگشایی" : "بستن تیکت"}
        </button>
      </>
    );
  return (
    <>
      {!admin && (
        <form
          className="ticket"
          onSubmit={(e) => {
            e.preventDefault();
            if (!message.trim()) return;
            const data = new FormData(e.currentTarget),
              id = crypto.randomUUID();
            if (
              save([
                {
                  id,
                  category: String(data.get("category")),
                  subject:
                    String(data.get("subject")).trim() || message.slice(0, 45),
                  order: String(data.get("order")),
                  assigned: "",
                  status: states[0],
                  messages: [
                    { text: message.trim(), admin: false, at: Date.now() },
                  ],
                },
                ...threads,
              ])
            ) {
              set("");
              select(id);
            }
          }}
        >
          <label>
            موضوع
            <input name="subject" maxLength={80} placeholder="عنوان درخواست" />
          </label>
          <label>
            دسته
            <select name="category">
              <option>خرید</option>
              <option>اشتراک</option>
              <option>کیف پول</option>
            </select>
          </label>
          <label>
            سفارش مرتبط
            <select name="order" defaultValue={order}>
              <option value="">بدون سفارش</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.title} · {o.id.slice(0, 6)}
                </option>
              ))}
            </select>
          </label>
          <label>
            پیام
            <input
              aria-label="پیام"
              required
              value={message}
              onChange={(e) => set(e.target.value)}
              maxLength={800}
            />
          </label>
          <button className="primary">ثبت پیام</button>
        </form>
      )}
      <h2>تیکت‌ها</h2>
      <div className="actions">
        <input
          placeholder="جستجوی تیکت"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select value={status} onChange={(e) => filter(e.target.value)}>
          <option value="">همه وضعیت‌ها</option>
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {list.map((t) => (
        <button
          className="row"
          key={t.id}
          onClick={() => {
            select(t.id);
            set("");
          }}
        >
          <span>
            {t.subject}
            <small>{t.messages.at(-1)?.text}</small>
          </span>
          {t.status}
        </button>
      ))}
      {!list.length && <p>تیکتی پیدا نشد.</p>}
      {legacy.map((m, i) => (
        <p key={i}>پیام قدیمی · {m}</p>
      ))}
    </>
  );
}
export function reminders(orders: Order[], days: number, now = Date.now()) {
  return orders
    .filter((o) => o.expires && o.status !== "بازگشت وجه")
    .map((o) => ({
      id: "expiry" + o.id,
      time: o.expires! - days * DAY,
      title: "انقضای اشتراک",
      body: o.title + " · " + date(o.expires!),
    }))
    .filter((x) => x.time <= now);
}
export function Notices({
  orders,
  credits,
  announcement,
}: {
  orders: Order[];
  credits: Credit[];
  announcement: string;
}) {
  const [read, mark] = useSaved<string[]>("opened", []);
  const [muted, mute] = useSaved<string[]>("muted", []);
  const [threads] = useSaved<Ticket[]>("threads", []);
  const [days] = useSaved("reminder", 5);
  const [promo] = useSaved("promo", "");
  const events = [
    ...orders.map((o) => ({
      id: o.id,
      title: "سفارش",
      body: o.title + " · " + o.status + " · " + money(o.amount),
      time: o.time,
    })),
    ...credits.map((c) => ({
      id: "c" + c.time,
      title: "کیف پول",
      body: money(c.amount),
      time: c.time,
    })),
    ...reminders(orders, days),
    ...threads.flatMap((t) =>
      t.messages
        .filter((m) => m.admin)
        .map((m) => ({
          id: t.id + m.at,
          title: "پشتیبانی",
          body: t.subject + " · " + m.text,
          time: m.at,
        })),
    ),
    ...[announcement, promo].flatMap((body, i) =>
      body
        ? [
            {
              id: i + body,
              title: i ? "پیشنهاد ویژه" : "اطلاعیه",
              body,
              time: 0,
            },
          ]
        : [],
    ),
  ]
    .filter((x) => !muted.includes(x.title))
    .sort((a, b) => b.time - a.time);
  return (
    <>
      <details>
        <summary>تنظیم اعلان‌ها</summary>
        {[
          "سفارش",
          "کیف پول",
          "انقضای اشتراک",
          "پشتیبانی",
          "اطلاعیه",
          "پیشنهاد ویژه",
        ].map((t) => (
          <label key={t}>
            <input
              type="checkbox"
              checked={!muted.includes(t)}
              onChange={(e) =>
                mute(
                  e.target.checked
                    ? muted.filter((s) => s !== t)
                    : [...muted, t],
                )
              }
            />
            {t}
          </label>
        ))}
      </details>
      {!events.length ? (
        <p>اعلانی ندارید.</p>
      ) : (
        <button
          onClick={() =>
            mark([...new Set([...read, ...events.map((e) => e.id)])])
          }
        >
          خواندن همه
        </button>
      )}
      {events.map((x) => (
        <details
          className="panel"
          key={x.id}
          onToggle={(e) => {
            if (e.currentTarget.open && !read.includes(x.id))
              mark([...read, x.id]);
          }}
        >
          <summary>
            {!read.includes(x.id) && "● "}
            {x.title} {x.time ? date(x.time) : ""}
          </summary>
          {x.body}
        </details>
      ))}
    </>
  );
}
export function Affiliate({ admin = false }: { admin?: boolean }) {
  const [config, save] = useSaved("partners", { eligible: true, rate: "0" });
  const [rows] = useSaved<Commission[]>("commissions", []);
  const [partners, savePartners] = useSaved("partner-list", [
    { name: "همکار آزمایشی ۱", active: true, count: 2 },
    { name: "همکار آزمایشی ۲", active: false, count: 0 },
  ]);
  const [info] = useSaved("referral", { link: "", count: 0 });
  const [copied, copy] = useState("");
  const [status, filter] = useState("");
  const csv = [
    "ref,amount_toman,status",
    ...rows.map((r) => [r.ref, r.amount, r.status].join(",")),
  ].join("\n");
  return (
    <>
      <section className="panel">
        <h2>معرفی دوستان</h2>
        <strong>
          {fa(info.count)} معرفی · {money(commissionTotal(rows))}
        </strong>
        <p>
          در انتظار · {money(commissionTotal(rows, "در انتظار"))}
          <br />
          تأیید شده · {money(commissionTotal(rows, "تأیید شده"))}
        </p>
        <small>
          فقط سفارش واجد شرایط مشتری معرفی‌شده پس از تأیید بررسی می‌شود. خرید
          شخصی پورسانت ندارد.
        </small>
        {info.link ? (
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(info.link);
                copy("کپی شد");
              } catch {
                copy(info.link);
              }
            }}
          >
            <Copy />
            کپی لینک
          </button>
        ) : (
          <p>لینک معرفی صادر نشده است.</p>
        )}
        {copied}
      </section>
      {admin && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            save({ eligible: d.has("eligible"), rate: String(d.get("rate")) });
          }}
        >
          <label>
            درصد پیشنهادی
            <input
              name="rate"
              defaultValue={config.rate}
              type="number"
              min="0"
              max="100"
              required
              step=".01"
            />
          </label>
          <label>
            <input
              type="checkbox"
              name="eligible"
              defaultChecked={config.eligible}
            />
            پذیرش همکار جدید
          </label>
          <button>ذخیره تنظیمات</button>
          <p>
            {config.eligible ? "پذیرش باز" : "پذیرش بسته"} · {config.rate}٪
          </p>
          <a
            href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
            download="partners.csv"
          >
            خروجی پورسانت
          </a>
        </form>
      )}
      {admin && (
        <>
          <h2>همکاران نمونه</h2>
          {partners.map((p, i) => (
            <label className="row" key={p.name}>
              {p.name} · {fa(p.count)} معرفی
              <input
                aria-label={"فعال " + p.name}
                type="checkbox"
                checked={p.active}
                onChange={(e) =>
                  savePartners(
                    partners.map((v, j) =>
                      i === j ? { ...v, active: e.target.checked } : v,
                    ),
                  )
                }
              />
            </label>
          ))}
        </>
      )}
      <h2>سوابق پورسانت</h2>
      <small>رکوردهای نمونهٔ سرور · بدون واریز</small>
      <select onChange={(e) => filter(e.target.value)}>
        <option value="">همه</option>
        <option>در انتظار</option>
        <option>تأیید شده</option>
      </select>
      {!rows.length && <p>پورسانتی ثبت نشده است.</p>}
      {rows
        .filter((r) => !status || r.status === status)
        .map((r) => (
          <p key={r.ref}>
            {date(r.time)} · {r.ref} · {money(r.amount)} · {r.status}
          </p>
        ))}
    </>
  );
}
