import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  ShoppingBag,
  UserRound,
  Wallet,
  ClipboardList,
  ArrowRight,
  Moon,
  Sun,
} from "lucide-react";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import type { AccountView } from "./midline";
import { date, fa, money } from "./ui";
import {
  DetailsDialog,
  NumberCatalog,
  SupportLink,
  Transactions,
  usePreference,
  WalletCard,
} from "./production-views";
import {
  numberServices,
  rentalMinutes,
  type SampleNumber,
} from "./virtual-number-fixture";

type TelegramApp = {
  initData: string;
  initDataUnsafe?: { user?: { photo_url?: string } };
  ready: () => void;
};
const telegram = (window as Window & { Telegram?: { WebApp?: TelegramApp } })
  .Telegram?.WebApp;
const photo = telegram?.initDataUnsafe?.user?.photo_url;
const avatarUrl = photo?.startsWith("https://") ? photo : undefined;
function legacyTheme() {
  try {
    return localStorage.getItem("mdln-v2-theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}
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
  const [theme, setTheme] = usePreference("mdln-v2-theme-mode", legacyTheme());
  const dark = theme === "dark";
  const [hidden, setHidden] = usePreference("mdln-v2-balance-hidden", false);
  const [favorites, setFavorites] = usePreference<string[]>(
    "mdln-v2-number-favorites",
    [],
  );
  const [service, select] =
    useState<(typeof numberServices)[number]["id"]>("telegram");
  const [sample, inspect] = useState<SampleNumber>();
  const [order, openOrder] = useState<AccountView["orders"][number]>();
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  function go(path: string) {
    if (active.path === path) return;
    history.pushState(null, "", base + path);
    navigate(currentSection());
    window.scrollTo(0, 0);
  }
  function showWallet() {
    go("wallet");
    requestAnimationFrame(() => {
      const transactions = document.getElementById("wallet-transactions");
      transactions?.focus({ preventScroll: true });
      transactions?.scrollIntoView({ block: "start" });
    });
  }
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([
      controller.signal,
      AbortSignal.timeout(10000),
    ]);
    async function load() {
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
        if (
          view.account?.unit !== "TOMAN" ||
          !Array.isArray(view.account.orders) ||
          (view.products !== null && !Array.isArray(view.products))
        )
          throw Error();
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
  const numbers = {
    service,
    select,
    favorites,
    inspect,
    favorite(id: string) {
      setFavorites(
        favorites.includes(id)
          ? favorites.filter((item) => item !== id)
          : [...favorites, id],
      );
    },
  };
  return (
    <main className="production-app">
      <header className="production-header">
        {active.path ? (
          <button aria-label="بازگشت به خانه" onClick={() => go("")}>
            <ArrowRight size={18} />
          </button>
        ) : avatarUrl ? (
          <img
            className="avatar"
            src={avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="avatar" aria-hidden="true">
            {account?.displayName.trim().charAt(0) || "M"}
          </span>
        )}
        <div>
          {active.path ? (
            <h1>{active.title}</h1>
          ) : (
            <strong>
              {account ? "سلام، " + account.displayName + " عزیز" : "خوش آمدید"}
            </strong>
          )}
        </div>
        <span className="brand">MDLN</span>
        <SupportLink />
        <button
          aria-label="تغییر تم"
          aria-pressed={dark}
          onClick={() => setTheme(dark ? "light" : "dark")}
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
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
          {["", "wallet"].includes(active.path) && (
            <WalletCard
              wallet={wallet}
              hidden={hidden}
              toggle={() => setHidden(!hidden)}
              showWallet={showWallet}
            />
          )}
          {active.path === "wallet" && wallet && (
            <Transactions wallet={wallet} />
          )}
          {["", "store"].includes(active.path) && (
            <NumberCatalog
              key={active.path}
              state={numbers}
              store={active.path === "store"}
              openStore={() => go("store")}
            />
          )}
          {["", "store"].includes(active.path) && (
            <>
              <h2>محصولات میدلاین</h2>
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
                <button
                  key={o.reference}
                  className="row production-order"
                  onClick={() => openOrder(o)}
                >
                  <ClipboardList size={20} />
                  <span>
                    <strong>{o.title}</strong>
                    <small>
                      <bdi>{o.reference}</bdi> · {date(o.at)}
                    </small>
                  </span>
                  <span>
                    <bdi>{money(o.amount)}</bdi>
                    <small>{o.status}</small>
                  </span>
                </button>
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
              go(path);
            }}
            aria-current={path === active.path ? "page" : undefined}
          >
            <Icon />
            {title}
          </a>
        ))}
      </nav>
      {sample && (
        <DetailsDialog
          title="جزئیات شمارهٔ نمونه"
          close={() => inspect(undefined)}
        >
          <h2>
            {sample.service.name} · {sample.flag} {sample.name}
          </h2>
          <p>
            کد کشور <bdi>+{fa(sample.dial)}</bdi> · اجارهٔ {fa(rentalMinutes)}{" "}
            دقیقه
          </p>
          <p>
            {fa(sample.stock)} عدد · <bdi>{money(sample.price)}</bdi>
          </p>
          <p>قیمت و موجودی نمونه‌اند. خرید و کسر موجودی غیرفعال است.</p>
        </DetailsDialog>
      )}
      {order && (
        <DetailsDialog title="جزئیات سفارش" close={() => openOrder(undefined)}>
          <h2>{order.title}</h2>
          <p>
            <bdi>{order.reference}</bdi>
          </p>
          <p>
            {date(order.at)} · {order.status}
          </p>
          <strong>{money(order.amount)}</strong>
          <p>
            <SupportLink label />
          </p>
        </DetailsDialog>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
