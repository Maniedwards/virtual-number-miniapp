import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  ShoppingBag,
  UserRound,
  Wallet,
  ClipboardList,
  Moon,
  Sun,
} from "lucide-react";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import type { AccountView } from "./midline";
import { date, money } from "./ui";

type TelegramApp = { initData: string; ready: () => void };
type ResponseData = {
  account: AccountView;
  products:
    { id: string; title: string; description: string; price: string }[] | null;
};
const base = import.meta.env.BASE_URL;
const sections = [
  { path: "", title: "خانه", icon: House },
  { path: "store", title: "فروشگاه", icon: ShoppingBag },
  { path: "orders", title: "سفارش‌ها", icon: ClipboardList },
  { path: "wallet", title: "کیف پول", icon: Wallet },
  { path: "account", title: "حساب من", icon: UserRound },
];
const currentSection = () =>
  sections.find(
    (s) => s.path === location.pathname.slice(base.length).replace(/\/$/, ""),
  ) ?? sections[0];

function App() {
  const [active, navigate] = useState(currentSection);
  useEffect(() => {
    const sync = () => navigate(currentSection());
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const [data, setData] = useState<ResponseData>();
  const [error, fail] = useState("");
  const [attempt, retry] = useState(0);
  const [dark, setDark] = useState(
    () => localStorage.getItem("mdln-v2-theme") === "dark",
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("mdln-v2-theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(10000),
    ]);
    async function load() {
      const telegram = (
        window as Window & { Telegram?: { WebApp?: TelegramApp } }
      ).Telegram?.WebApp;
      telegram?.ready?.();
      if (!telegram?.initData) {
        fail("این صفحه را از مینی‌اپ تلگرام باز کنید.");
        return;
      }
      try {
        const config = await fetch(base + "midline-config.json", {
          signal,
          cache: "no-store",
        });
        if (!config.ok) throw Error();
        const { apiUrl } = await config.json();
        if (typeof apiUrl !== "string" || !apiUrl) {
          fail("نشانی سرویس حساب در تنظیمات نصب وارد نشده است.");
          return;
        }
        const endpoint = new URL(apiUrl);
        if (
          endpoint.protocol !== "https:" ||
          endpoint.username ||
          endpoint.password ||
          endpoint.search ||
          endpoint.hash
        )
          throw Error();
        const result = await fetch(endpoint, {
          method: "POST",
          signal,
          cache: "no-store",
          credentials: "omit",
          redirect: "error",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData: telegram.initData }),
        });
        if (result.status === 401 || result.status === 403) {
          fail("نشست معتبر نیست. مینی‌اپ را دوباره از تلگرام باز کنید.");
          return;
        }
        if (result.status === 404) {
          fail("حساب پیدا نشد.");
          return;
        }
        if (!result.ok) throw Error();
        const view: ResponseData = await result.json();
        if (view.account?.unit !== "TOMAN") throw Error();
        setData(view);
      } catch {
        if (!controller.signal.aborted)
          fail("دریافت اطلاعات میدلاین ممکن نشد.");
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  const account = data?.account;
  const wallet = account?.wallet;
  return (
    <main className="production-app">
      <header>
        <span className="brand">MDLN</span>
        <h1>{active.title}</h1>
        <button aria-label="تغییر تم" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
      </header>
      {error ? (
        <section className="panel">
          <p role="alert">{error}</p>
          <button
            onClick={() => {
              fail("");
              retry(attempt + 1);
            }}
          >
            تلاش مجدد
          </button>
        </section>
      ) : !account ? (
        <p role="status">در حال دریافت اطلاعات…</p>
      ) : (
        <>
          {active.path === "" && <h2>خوش آمدید، {account.displayName}</h2>}
          {["", "wallet"].includes(active.path) &&
            (wallet ? (
              <article className="hero">
                <div className="art" />
                موجودی کیف پول<strong>{money(wallet.balance)}</strong>
              </article>
            ) : (
              <p>کیف پول پیدا نشد.</p>
            ))}
          {active.path === "wallet" && wallet && (
            <>
              <h2>گردش کیف پول</h2>
              {wallet.transactions.length === 0 && <p>گردشی ثبت نشده است.</p>}
              {wallet.transactions.map((transaction, index) => (
                <section className="row" key={index}>
                  <span>
                    {transaction.reference}
                    <small>{date(transaction.at)}</small>
                  </span>
                  <bdi>{money(transaction.deltaToman)}</bdi>
                </section>
              ))}
            </>
          )}
          {["", "store"].includes(active.path) && (
            <>
              <h2>محصولات</h2>
              {data.products === null ? (
                <p>فهرست محصولات در دسترس نیست.</p>
              ) : (
                data.products.length === 0 && (
                  <p>محصولی برای نمایش وجود ندارد.</p>
                )
              )}
              {data.products
                ?.slice(0, active.path === "" ? 4 : undefined)
                .map((p) => (
                  <article className="panel product-card" key={p.id}>
                    <h2>{p.title}</h2>
                    <p>{p.description}</p>
                    <bdi className="product-price">{money(p.price)}</bdi>
                  </article>
                ))}
            </>
          )}
          {active.path === "account" && (
            <section className="panel">
              <h2>{account.displayName}</h2>
            </section>
          )}
          {active.path === "orders" && (
            <>
              {account.orders.length === 0 && <p>سفارشی ثبت نشده است.</p>}
              {account.orders.map((o) => (
                <article key={o.reference} className="panel">
                  <h2>{o.title}</h2>
                  <p>{o.status}</p>
                  <small>
                    {o.reference} · {date(o.at)}
                  </small>
                  <bdi>{money(o.amount)}</bdi>
                </article>
              ))}
            </>
          )}
        </>
      )}
      <nav className="production-nav" aria-label="بخش‌های برنامه">
        {sections.map(({ path, title, icon: Icon }) => (
          <a
            key={path}
            href={base + path}
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              if (active.path === path) return;
              history.pushState(null, "", base + path);
              navigate(currentSection());
              window.scrollTo(0, 0);
            }}
            aria-current={path === active.path ? "page" : undefined}
          >
            <Icon />
            {title}
          </a>
        ))}
      </nav>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
