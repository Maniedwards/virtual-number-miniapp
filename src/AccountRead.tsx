import { useEffect, useState } from "react";
import type { AccountView } from "./midline";
import { date, money } from "./ui";
export function AccountRead() {
  const [view, set] = useState<AccountView>();
  const [error, fail] = useState("");
  const [dark, toggle] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const r = await fetch("/fixture/account", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!r.ok)
          return fail(
            r.status === 404
              ? "حساب پیدا نشد"
              : r.status === 401 || r.status === 403
                ? "نشست معتبر نیست یا دسترسی ندارید"
                : "اطلاعات در دسترس نیست",
          );
        set(await r.json());
      } catch {
        fail("ارتباط با سرویس برقرار نشد");
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return (
    <main>
      <header>
        <h1>حساب من</h1>
        <button onClick={() => toggle(!dark)}>تغییر تم</button>
      </header>
      <div className="demo">فقط خواندنی · هویت و اطلاعات مصنوعی</div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !view ? (
        <div className="loading" />
      ) : (
        <>
          <h2>{view.displayName}</h2>
          {view.wallet ? (
            <>
              <article className="hero">
                <div className="art" />
                موجودی کیف پول<strong>{money(view.wallet.balance)}</strong>
              </article>
              <h2>گردش کیف پول</h2>
              {!view.wallet.transactions.length && <p>گردشی ثبت نشده است.</p>}
              {view.wallet.transactions.map((t) => (
                <section className="row" key={t.reference + t.at}>
                  <span>
                    {t.reference}
                    <small>{date(t.at)}</small>
                  </span>
                  <bdi>{money(t.deltaToman)}</bdi>
                </section>
              ))}
            </>
          ) : (
            <p>کیف پول پیدا نشد.</p>
          )}
          <h2>تاریخچه سفارش</h2>
          {!view.orders.length && <p>سفارشی ثبت نشده است.</p>}
          {view.orders.map((o) => (
            <section className="panel" key={o.reference}>
              {o.title} · {o.status}
              <small>
                {o.reference} · {date(o.at)}
              </small>
              {money(o.amount)}
            </section>
          ))}
          <h2>اشتراک‌های من</h2>
          {!view.subscriptions.length && <p>اشتراکی ثبت نشده است.</p>}
          {view.subscriptions.map((s) => (
            <section className="panel" key={s.title + s.endsAt}>
              {s.title}
              <small>پایان دوره · {date(s.endsAt)}</small>
            </section>
          ))}
        </>
      )}
    </main>
  );
}
