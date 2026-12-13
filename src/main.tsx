import { AccountRead } from "./AccountRead";
import { fixture, offers } from "./fixtures";
import { discount, flatten, subscription } from "./commerce";
import { initialize, sandbox, warn } from "./session";
import { Carousel, Mark, popular } from "./Carousel";
import { useMemo, lazy, Suspense, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Bell,
  CalendarDays,
  Handshake,
  Sparkles,
  Package,
  ShoppingBag,
  ClipboardList,
  Wallet,
  UserRound,
  Moon,
  Sun,
  Headset,
  Eye,
  EyeOff,
  Plus,
  List,
  ChevronLeft,
  Smartphone,
  Flag,
  Globe,
  Heart,
  Search,
  X,
  Check,
  ArrowRight,
} from "lucide-react";
import { keyFor, startingBalance, type Credit } from "./storage";
import "@fontsource-variable/vazirmatn";
import "./style.css";
import { mock, currentCatalog, names, type Order } from "./provider";
import { money, fa, date, useSaved } from "./ui";
const Details = lazy(() =>
  import("./Services").then((m) => ({ default: m.Details })),
);
const Tickets = lazy(() =>
  import("./Services").then((m) => ({ default: m.Tickets })),
);
const Notices = lazy(() =>
  import("./Services").then((m) => ({ default: m.Notices })),
);
const Affiliate = lazy(() =>
  import("./Services").then((m) => ({ default: m.Affiliate })),
);
const Subscriptions = lazy(() =>
  import("./Services").then((m) => ({ default: m.Subscriptions })),
);
const admin = location.pathname === "/admin";
const Admin = lazy(() => import("./Admin"));
type Telegram = {
  ready(): void;
  expand(): void;
  colorScheme: string;
  viewportStableHeight: number;
  safeAreaInset?: { top: number; bottom: number };
  onEvent(k: string, f: () => void): void;
  initDataUnsafe: {
    start_param?: string;
    user?: {
      first_name: string;
      last_name?: string;
      username?: string;
      photo_url?: string;
    };
  };
  BackButton: {
    show(): void;
    hide(): void;
    onClick(f: () => void): void;
    offClick(f: () => void): void;
  };
  HapticFeedback?: { selectionChanged(): void };
};
const tg = __STAGING__
  ? undefined
  : (window as Window & { Telegram?: { WebApp: Telegram } }).Telegram?.WebApp;
const user = tg?.initDataUnsafe.user;
const nav = ["خانه", "فروشگاه", "سفارش‌ها", "کیف پول", "حساب من"];
const icons = [House, ShoppingBag, ClipboardList, Wallet, UserRound];
const themes = ["روشن", "تاریک", "هماهنگ با تلگرام"];
const statuses = ["همه سفارش‌ها", "فعال", "تکمیل‌شده", "لغوشده", "بازگشت وجه"];
const support = "پشتیبانی";
const policies: Record<string, string> = {
  [support]:
    "پیام آزمایشی فقط در همین مرورگر ذخیره می‌شود. اطلاعات شخصی وارد نکنید.",
  "حریم خصوصی":
    "اطلاعات نمایشی در مرورگر و پایگاه موقت آزمایشی ذخیره می‌شوند. پاک کردن داده‌های مرورگر رکورد سرور را حذف نمی‌کند. اطلاعات شخصی وارد نکنید.",
  "شرایط استفاده":
    "این محیط تنها برای آزمایش است. شماره واقعی صادر نمی‌شود. فقط استفاده قانونی و مجاز است.",
  "پرسش‌های متداول":
    "چرا شماره دریافت نکردم؟ سفارش آزمایشی است و به تأمین‌کننده فرستاده نمی‌شود.",
  "افزایش موجودی":
    "پرداخت با ستاره‌های تلگرام هنوز فعال نیست. انتقال بانکی و TON غیرفعال‌اند.",
};
function Logo({ i }: { i: number }) {
  if (i >= 6) return i === 6 ? <Sparkles /> : <Package />;
  return i === 5 ? (
    <Globe size={38} />
  ) : (
    <img
      className={"logo l" + i}
      alt=""
      src={
        "/" +
        ["Telegram", "Whatsapp", "Gmail", "Instagram", "Openai"][i] +
        ".svg"
      }
    />
  );
}
type Item = Awaited<ReturnType<typeof mock.catalog>>[number];
function App() {
  const [theme, setTheme] = useSaved("theme", 2);
  const [scheme, sync] = useState(tg?.colorScheme);
  const dark = theme === 1 || (theme === 2 && scheme === "dark");
  const toggle = (
    <button aria-label="تغییر تم" onClick={() => setTheme(dark ? 0 : 1)}>
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  const [page, jump] = useState(
    Math.max(
      0,
      ["home", "store", "orders", "wallet", "profile"].indexOf(
        tg?.initDataUnsafe.start_param || location.hash.slice(1),
      ),
    ),
  );
  const [sheet, show] = useState("");
  const [items, set] = useState<Item[]>(() => {
      try {
        return admin ? [] : currentCatalog();
      } catch {
        return [];
      }
    }),
    [error, fail] = useState("");
  const [service, select] = useState(0),
    [query, search] = useState(""),
    [sort, orderBy] = useState(0);
  const [hidden, hide] = useSaved("hidden", false),
    [favorites, save] = useSaved<string[]>("favorites", []),
    [recent, view] = useSaved<string[]>("recent", []);
  const [orders, record] = useSaved<Order[]>("orders", []),
    [catalog] = useSaved("catalog", fixture),
    [codes] = useSaved("offers", offers),
    [days] = useSaved("reminder", 5);
  const products = useMemo(() => flatten(catalog, true), [catalog]);
  const [category, setCategory] = useState("numbers");
  const [coupon, setCoupon] = useState("");
  const [operation, operationId] = useState("");
  const [ticketOrder, related] = useState("");
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => {
      tick(Date.now());
      if (!admin) void load();
    }, 60000);
    return () => clearInterval(timer);
  }, []);
  const [tab, filter] = useState(0),
    [fav, only] = useState(false);
  const [min, amount] = useState(""),
    [since, from] = useState("");
  const [chosen, pick] = useState<Item>(),
    [expires, expire] = useState(0),
    [detail, inspect] = useState<Order>();
  const [announcement] = useSaved("announcement", "");
  const [balanceVisible, setVisible] = useState(false);
  const [credits, credit] = useSaved<Credit[]>("credits", []);
  const { valid, due, off } = chosen
    ? discount(chosen, coupon, codes, orders, "sandbox", now)
    : { valid: false, due: "0", off: "0" };
  const subscriptions = orders.filter((o) => o.expires && o.expires > now);
  function review(p: Item) {
    operationId(crypto.randomUUID());
    tick(Date.now());
    setCoupon("");
    pick(p);
    fail("");
    expire(Date.now() + 120000);
    setVisible(!hidden);
    show("بررسی خرید");
  }
  function open(p: Item) {
    view([p.id, ...recent.filter((x) => x !== p.id)].slice(0, 3));
    pick(p);
    if (p.prefix) review(p);
    else show("جزئیات محصول");
  }
  function browse(id: string) {
    go(1);
    setCategory(id);
  }
  const [touch, start] = useState(0);
  const [creditId, setCreditId] = useState("");
  const balance = orders.reduce(
    (v, o) => v - BigInt(o.amount),
    startingBalance(credits),
  );
  const [loading, busy] = useState(!items.length);
  useEffect(() => {
    const refresh = (e: StorageEvent) => {
      if (["pricing", "catalog", "orders"].some((k) => e.key === keyFor(k)))
        void load();
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  const load = () =>
    mock
      .catalog()
      .then((data) => {
        set(data);
        if (!sheet) fail("");
      })
      .catch(() => fail("خطا در دریافت فهرست"))
      .finally(() => busy(false));
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    if (!admin && !items.length) void load();
    const viewport = () => {
      if (tg) {
        document.documentElement.style.setProperty(
          "--top",
          (tg.safeAreaInset?.top || 0) + "px",
        );
        document.documentElement.style.setProperty(
          "--bottom",
          (tg.safeAreaInset?.bottom || 0) + "px",
        );
        sync(tg.colorScheme);
      }
    };
    tg?.ready();
    tg?.expand();
    viewport();
    tg?.onEvent("themeChanged", viewport);
    tg?.onEvent("viewportChanged", viewport);
  }, []);
  function go(p: number) {
    jump(p);
    setCategory("numbers");
    show("");
    only(false);
    search("");
    filter(0);
    window.scrollTo(0, 0);
  }
  function back() {
    if (sheet) show("");
    else go(0);
  }
  useEffect(() => {
    const b = tg?.BackButton;
    if (!b) return;
    if (sheet || page) b.show();
    else b.hide();
    b.onClick(back);
    return () => b.offClick(back);
  }, [sheet, page]);
  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") show("");
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [sheet]);
  if (admin)
    return (
      <Suspense fallback={<div className="loading" />}>
        <Admin toggle={toggle} />
      </Suspense>
    );
  if (!__STAGING__ && import.meta.env.PROD)
    return <main>اتصال امن به میدلاین هنوز فعال نشده است.</main>;
  const avatar = user?.photo_url ? (
    <img className="avatar" src={user.photo_url} />
  ) : (
    <b className="avatar">M</b>
  );
  const name = user?.first_name || "مانی";
  const wallet = (
    <>
      <article
        className="hero"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.transform =
            "perspective(700px) rotateY(" +
            6 * ((e.clientX - box.left) / box.width - 0.5) +
            "deg)";
        }}
        onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
      >
        <div className="art" />
        <div className="line">
          <Wallet size={20} />
          موجودی کیف پول
          <button
            aria-label="نمایش یا پنهان کردن"
            onClick={() => hide(!hidden)}
          >
            {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <strong>
          {hidden ? "••••••" : fa(balance)} <small>ریال</small>
        </strong>
        <small>{name} · MDLN ۰۰۱</small>
      </article>
      <div className="actions">
        <button
          className="primary"
          onClick={() => {
            setCreditId(crypto.randomUUID());
            show("افزایش موجودی");
          }}
        >
          <Plus />
          افزایش موجودی
        </button>
        <button
          onClick={() => {
            go(3);
            requestAnimationFrame(() =>
              document.querySelector("#history")?.scrollIntoView(),
            );
          }}
        >
          <List />
          تراکنش‌ها
        </button>
      </div>
    </>
  );
  const grid = (
    <div className="grid">
      {names.map((n, i) => (
        <button
          key={n}
          className={page === 1 && service === i && !fav ? "active" : ""}
          onClick={() => {
            select(i);
            go(1);
          }}
        >
          <Logo i={i} />
          {n}
        </button>
      ))}
    </div>
  );
  function openOrder(o: Order) {
    inspect(o);
    show("جزئیات سفارش");
  }
  const rows = (list: Order[]) =>
    list.length ? (
      list.map((o) => {
        const p = products.find((p) => p.id === o.product);
        return (
          <button className="row" key={o.id} onClick={() => openOrder(o)}>
            <Logo i={p?.i ?? 7} />
            <span>
              {o.title ?? p?.name} · {o.plan ?? p?.country}
              <small>
                {date(o.time)} · {o.id.slice(0, 6)}
              </small>
            </span>
            <span>
              {money(o.amount)}
              <small>{o.status}</small>
            </span>
            <ChevronLeft />
          </button>
        );
      })
    ) : (
      <p>هنوز موردی ثبت نشده است.</p>
    );
  const countries = (list: Item[]) =>
    list.length ? (
      list.map((p) => (
        <section className="row" key={p.id}>
          <button
            className="country"
            onClick={() => {
              open(p);
            }}
          >
            <span className="flag">
              {p.prefix ? (
                p.flag
              ) : (
                <Mark good={catalog.goods.find((g) => g.id === p.group)} />
              )}
            </span>
            <span>
              {p.prefix ? p.country : p.name}
              <small>
                {p.prefix ? (
                  <>
                    {p.name} · <bdi>+{fa(p.prefix)}</bdi>
                  </>
                ) : (
                  p.duration
                )}{" "}
                · {p.stock ? fa(p.stock) + " عدد" : "ناموجود"}
              </small>
            </span>
            <b>{money(p.price)}</b>
          </button>
          <button
            aria-label="علاقه‌مندی"
            onClick={() =>
              save(
                favorites.includes(p.id)
                  ? favorites.filter((x) => x !== p.id)
                  : [p.id, ...favorites],
              )
            }
          >
            <Heart
              size={18}
              fill={favorites.includes(p.id) ? "currentColor" : "none"}
            />
          </button>
          <ChevronLeft size={16} />
        </section>
      ))
    ) : (
      <p>موردی پیدا نشد.</p>
    );
  const categories = (
    <div className="tabs" aria-label="دسته‌بندی فروشگاه">
      {catalog.categories
        .filter((c) => !c.hidden)
        .map((c) => (
          <button
            key={c.id}
            className={category === c.id && !fav ? "active" : ""}
            onClick={() => browse(c.id)}
          >
            {c.title}
          </button>
        ))}
    </div>
  );
  const list = (
    page !== 1 ? [] : fav || category === "numbers" ? items : popular(items)
  )
    .filter(
      (p) =>
        (fav
          ? favorites.includes(p.id)
          : category !== "numbers"
            ? p.category === category
            : p.prefix && (query || service === p.i)) &&
        (p.name + p.country + "+" + p.prefix)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        [
          Number(a.price) - Number(b.price),
          Number(b.price) - Number(a.price),
          b.popularity - a.popularity,
          b.stock - a.stock,
        ][sort],
    );
  return (
    <main
      onClick={(e) => {
        if ((e.target as Element).closest("button"))
          tg?.HapticFeedback?.selectionChanged();
      }}
    >
      <header>
        {page ? (
          <button aria-label="بازگشت" onClick={back}>
            <ArrowRight />
          </button>
        ) : (
          avatar
        )}
        <div>
          {page ? (
            <h1>{nav[page]}</h1>
          ) : (
            <>
              سلام، {name} عزیز<small>خوش اومدی</small>
            </>
          )}
        </div>
        <b className="brand">MDLN</b>
        <button aria-label="اعلان‌ها" onClick={() => show("اعلان‌ها")}>
          <Bell />
        </button>
        <button
          aria-label={support}
          onClick={() => {
            related("");
            show(support);
          }}
        >
          <Headset />
        </button>
        {toggle}
      </header>
      <div className="demo">
        نسخه آزمایشی · داده‌ها و خریدها شبیه‌سازی شده‌اند
      </div>
      {error && !items.length && (
        <button
          onClick={() => {
            busy(true);
            void load();
          }}
        >
          تلاش مجدد
        </button>
      )}
      <div key={page} className="page">
        {page === 0 && (
          <>
            {wallet}
            <h2>خدمات میدلاین</h2>
            <div className="grid quick">
              {[
                Smartphone,
                Sparkles,
                Package,
                CalendarDays,
                Handshake,
                Headset,
              ].map((Icon, i) => {
                const cat = catalog.categories.find(
                  (c) => c.id === ["numbers", "ai", "digital"][i],
                );
                const title =
                  cat?.title ??
                  ["", "", "", "اشتراک‌های من", "همکاری در فروش", support][i];
                if (cat?.hidden) return null;
                return (
                  <button
                    key={i}
                    onClick={() => {
                      if (cat) browse(cat.id);
                      else {
                        related("");
                        show(title);
                      }
                    }}
                  >
                    <span className="glyph">
                      <Icon />
                    </span>
                    {title}
                  </button>
                );
              })}
            </div>
            {announcement && (
              <section className="panel">{announcement}</section>
            )}
            {popular(items).length > 0 && (
              <>
                <h2>
                  محصولات منتخب
                  <i />
                  <button onClick={() => browse(popular(items)[0].category)}>
                    مشاهده محصولات
                  </button>
                </h2>
                <Carousel items={items} goods={catalog.goods} open={open} />
              </>
            )}
            {!!subscriptions.length && (
              <>
                <h2>اشتراک‌های فعال</h2>
                {subscriptions.slice(0, 3).map((o) => (
                  <button
                    className="row"
                    key={o.id}
                    onClick={() => show("اشتراک‌های من")}
                  >
                    {o.title}
                    <small>
                      {subscription(o, days).status} ·{" "}
                      {fa(subscription(o, days).left)} روز
                    </small>
                  </button>
                ))}
              </>
            )}
            {codes
              .filter(
                (c) =>
                  c.active &&
                  (!c.start || Date.parse(c.start) <= now) &&
                  (!c.end || now < Date.parse(c.end)),
              )
              .map((c) => (
                <div className="row" key={c.code}>
                  کد تخفیف آزمایشی <bdi>{c.code}</bdi>
                  {c.kind === "fixed" ? money(c.value) : c.value + "٪"}
                </div>
              ))}
            {catalog.categories.some(
              (c) => c.id === "numbers" && !c.hidden,
            ) && (
              <>
                <h2>
                  <Smartphone />
                  شماره مجازی
                  <i />
                  <button onClick={() => go(1)}>
                    مشاهده همه <ChevronLeft size={16} />
                  </button>
                </h2>
                {grid}
                <h2>
                  <Flag />
                  کشورها <i />
                  {names[service]}
                </h2>
                {items.length
                  ? countries(items.filter((p) => p.i === service).slice(0, 3))
                  : error ||
                    (loading ? (
                      <div className="loading" />
                    ) : (
                      <p>کالایی موجود نیست.</p>
                    ))}{" "}
              </>
            )}
            {!!orders.length && (
              <>
                <h2>سفارش‌های اخیر</h2>
                {rows(orders.slice(0, 2))}
              </>
            )}
            {!!favorites.length && (
              <>
                <h2>علاقه‌مندی‌ها</h2>
                {countries(items.filter((p) => favorites.includes(p.id)))}
              </>
            )}
            {!!recent.length && (
              <>
                <h2>بازدیدهای اخیر</h2>
                {countries(items.filter((p) => recent.includes(p.id)))}
              </>
            )}
          </>
        )}
        {page === 1 && (
          <>
            {categories}
            <label className="line">
              <Search />
              <input
                placeholder={
                  category !== "numbers" || fav
                    ? "جستجوی محصول"
                    : "جستجوی کشور، کد یا سرویس"
                }
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <button
                aria-label="فقط علاقه‌مندی‌ها"
                className={fav ? "active" : ""}
                onClick={() => only(!fav)}
              >
                <Heart />
              </button>
            </label>
            {category === "numbers" && !fav && (
              <>
                <h2>برای کدام سرویس؟</h2>
                {grid}
                <h2>
                  نوع شماره
                  <i />
                  <small>اجاره آزمایشی · ۳۰ دقیقه</small>
                </h2>
              </>
            )}
            <h2>
              {fav
                ? "علاقه‌مندی‌ها"
                : category !== "numbers"
                  ? "محصولات"
                  : "کشورها"}
              <i />
              <select value={sort} onChange={(e) => orderBy(+e.target.value)}>
                {[
                  "ارزان‌ترین",
                  "گران‌ترین",
                  "محبوب‌ترین",
                  "بیشترین موجودی",
                ].map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </h2>
            {loading ? (
              <div className="loading" />
            ) : error && !items.length ? (
              error
            ) : (
              countries(list)
            )}
          </>
        )}
        {page === 2 && (
          <>
            <div className="tabs">
              {statuses.map((s, i) => (
                <button
                  key={s}
                  className={tab === i ? "active" : ""}
                  onClick={() => filter(i)}
                >
                  {s}
                </button>
              ))}
            </div>
            {rows(orders.filter((o) => !tab || o.status === statuses[tab]))}
          </>
        )}
        {page === 3 && (
          <>
            {wallet}
            <h2 id="history">تراکنش‌ها</h2>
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
                حداقل مبلغ (ریال)
                <input
                  type="number"
                  min="0"
                  value={min}
                  onChange={(e) => amount(e.target.value)}
                />
              </label>
            </div>
            {credits
              .filter(
                (c) =>
                  Number(c.amount) >= +min &&
                  (!since || c.time >= Date.parse(since)),
              )
              .map((c) => (
                <section className="row" key={c.time}>
                  شارژ آزمایشی <small>{date(c.time)}</small>
                  {money(c.amount)}
                </section>
              ))}
            {rows(
              orders.filter(
                (o) =>
                  Number(o.amount) >= +min &&
                  (!since || o.time >= Date.parse(since)),
              ),
            )}
            <h2>در انتظار پرداخت و بازگشت وجه</h2>
            <p>موردی ثبت نشده است.</p>
          </>
        )}
        {page === 4 && (
          <>
            <section className="panel">
              {avatar}
              <h2>
                {name} {user?.last_name}
              </h2>
              {user?.username && <bdi>@{user.username}</bdi>}
              <p>حساب آزمایشی ۰۰۱ · {fa(orders.length)} سفارش</p>
              {!hidden && money(balance)}
            </section>
            <h2>ظاهر</h2>
            <div className="tabs">
              {themes.map((v, i) => (
                <button
                  key={v}
                  className={theme === i ? "active" : ""}
                  onClick={() => setTheme(i)}
                >
                  {v}
                </button>
              ))}
            </div>
            {["اعلان‌ها", "اشتراک‌های من", "همکاری در فروش"].map((v) => (
              <button className="row" key={v} onClick={() => show(v)}>
                {v}
                <ChevronLeft />
              </button>
            ))}
            <button
              className="row"
              onClick={() => {
                go(1);
                only(true);
              }}
            >
              علاقه‌مندی‌ها
              <Heart />
            </button>
            {Object.keys(policies)
              .slice(0, 4)
              .map((v) => (
                <button className="row" key={v} onClick={() => show(v)}>
                  {v}
                  <ChevronLeft />
                </button>
              ))}
            <p>MDLN · v1.0</p>
          </>
        )}
      </div>
      <nav>
        <i style={{ transform: "translateX(" + -100 * page + "%)" }} />
        {nav.map((n, i) => {
          const Icon = icons[i];
          return (
            <button
              key={n}
              aria-current={page === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <Icon />
              {n}
            </button>
          );
        })}
      </nav>
      {sheet && (
        <div className="shade" onClick={() => show("")}>
          <section
            role="dialog"
            aria-label={sheet}
            className="sheet"
            key={sheet}
            onTouchStart={(e) => start(e.touches[0].clientY)}
            onTouchEnd={(e) => {
              if (
                !e.currentTarget.scrollTop &&
                e.changedTouches[0].clientY - touch > 85
              )
                show("");
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <h2>{sheet}</h2>
              <button autoFocus aria-label="بستن" onClick={() => show("")}>
                <X />
              </button>
            </header>
            {policies[sheet]}
            {sheet === "افزایش موجودی" && (
              <button
                className="primary"
                onClick={async (e) => {
                  const button = e.currentTarget;
                  button.disabled = true;
                  try {
                    if (__STAGING__) {
                      const result = await sandbox("credit", {
                        operation: creditId,
                      });
                      if (!credit(result.credits)) return;
                    } else
                      credit([
                        { amount: "1000000", time: Date.now() },
                        ...credits,
                      ]);
                  } catch {
                    button.disabled = false;
                    warn();
                    return;
                  }
                  show("اعتبار آزمایشی اضافه شد");
                }}
              >
                افزودن ۱٬۰۰۰٬۰۰۰ ریال آزمایشی
              </button>
            )}
            <Suspense fallback={<div className="loading" />}>
              {sheet === support && (
                <Tickets orders={orders} order={ticketOrder} />
              )}
              {sheet === "اعلان‌ها" && (
                <Notices {...{ credits, orders, announcement }} />
              )}
              {sheet === "همکاری در فروش" && <Affiliate />}
              {sheet === "جزئیات محصول" && chosen && (
                <Details
                  key={chosen.id}
                  item={chosen}
                  goods={catalog.goods}
                  {...{ items, review, open }}
                />
              )}
              {sheet === "اشتراک‌های من" && (
                <Subscriptions
                  orders={orders}
                  support={(o) => {
                    related(o.id);
                    show(support);
                  }}
                  renew={(o) => {
                    const p = items.find((p) => p.id === o.product);
                    if (p) review(p);
                    else show("این طرح در دسترس نیست");
                  }}
                />
              )}
            </Suspense>
            {sheet === "بررسی خرید" && chosen && (
              <>
                <h2>
                  <Logo i={chosen.i} />
                  {chosen.name} · {chosen.country}
                </h2>
                <p>
                  {chosen.prefix
                    ? "اجاره آزمایشی ۳۰ دقیقه · بدون صدور شماره یا امکان لغو"
                    : chosen.country + " · بدون فعال‌سازی واقعی"}
                </p>
                <label>
                  کد تخفیف آزمایشی
                  <input
                    dir="ltr"
                    value={coupon}
                    onChange={(e) => setCoupon(e.target.value)}
                  />
                </label>
                {!valid && (
                  <p role="alert">کد معتبر نیست یا شرایط استفاده برقرار نیست</p>
                )}
                <p>
                  مبلغ اولیه · {money(chosen.price)}
                  <br />
                  تخفیف · {money(off)}
                </p>
                مبلغ قابل پرداخت <b>{money(due)}</b>
                <p>
                  <button onClick={() => setVisible(!balanceVisible)}>
                    موجودی و مانده <Eye />
                  </button>
                  {balanceVisible &&
                    money(balance) + " ← " + money(balance - BigInt(due))}
                </p>
                {error ||
                  (!chosen.stock ? (
                    "ناموجود"
                  ) : !valid ? null : balance < BigInt(due) ? (
                    "موجودی کافی نیست"
                  ) : (
                    <button
                      className="primary"
                      onClick={async (e) => {
                        e.currentTarget.disabled = true;
                        try {
                          const input = {
                            id: chosen.id,
                            price: chosen.price,
                            rate: chosen.rate,
                            expires,
                            coupon,
                            operation,
                            due,
                            plan: chosen.country,
                          };
                          const local = await mock.reserve(input, balance);
                          const result = __STAGING__
                            ? await sandbox("buy", input)
                            : { orders: [local, ...orders] };
                          const o = result.orders.find(
                            (x) => x.id === operation,
                          )!;
                          if (!record(result.orders)) return;
                          void load();
                          openOrder(o);
                        } catch {
                          fail(
                            "قیمت یا زمان اعتبار تغییر کرد. دوباره انتخاب کنید.",
                          );
                          void load();
                        }
                      }}
                    >
                      تأیید خرید آزمایشی
                    </button>
                  ))}
              </>
            )}
            {sheet === "جزئیات سفارش" && detail && (
              <>
                <h2>
                  <Check />
                  {detail.title ??
                    products.find((p) => p.id === detail.product)?.name}{" "}
                  ·{" "}
                  {detail.plan ??
                    products.find((p) => p.id === detail.product)?.country}
                </h2>
                <bdi>{detail.id}</bdi>
                <p>
                  {date(detail.time)} · ثبت آزمایشی ← {detail.status}
                </p>
                <b>{money(detail.amount)}</b>
                <p>لغو غیرفعال · بازگشت وجه ثبت نشده</p>
                <p>{detail.instructions}</p>
                <button
                  onClick={() => {
                    related(detail.id);
                    show(support);
                  }}
                >
                  {support}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
function Entry() {
  const [status, set] = useState(__STAGING__ ? "loading" : "ok");
  const [problem, report] = useState(false);
  function start() {
    set("loading");
    void initialize()
      .then(() => set("ok"))
      .catch(() => set("error"));
  }
  useEffect(() => {
    const onError = () => report(true);
    window.addEventListener("storage-error", onError);
    if (__STAGING__) start();
    return () => window.removeEventListener("storage-error", onError);
  }, []);
  if (status === "loading")
    return <main className="loading">در حال بارگذاری…</main>;
  if (status === "error")
    return (
      <main>
        ارتباط یا ذخیره‌سازی آزمایشی در دسترس نیست.
        <button onClick={start}>تلاش مجدد</button>
      </main>
    );
  return (
    <>
      {problem && (
        <button
          className="warning"
          role="alert"
          onClick={() => location.reload()}
        >
          تغییر تأیید نشد · بارگذاری مجدد
        </button>
      )}
      <App />
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  import.meta.env.PROD && !__STAGING__ ? (
    <main>
      <h1>MDLN</h1>
      <p>اتصال امن به میدلاین هنوز فعال نشده است.</p>
    </main>
  ) : __STAGING__ && location.pathname === "/account" ? (
    <AccountRead />
  ) : (
    <Entry />
  ),
);
