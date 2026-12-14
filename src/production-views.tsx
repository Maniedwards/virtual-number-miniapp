import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  Eye,
  EyeOff,
  Flag,
  Globe,
  Headset,
  Heart,
  List,
  Plus,
  Search,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import type { AccountView } from "./midline";
import { date, fa, money } from "./ui";
import {
  numberServices,
  rentalMinutes,
  sampleNumbers,
  searchKey,
  type SampleNumber,
} from "./virtual-number-fixture";

export const supportUrl = "https://t.me/mdln_ai";
type Service = (typeof numberServices)[number];
type NumberState = {
  service: Service["id"];
  select: (service: Service["id"]) => void;
  favorites: string[];
  favorite: (id: string) => void;
  inspect: (number: SampleNumber) => void;
};

export function usePreference<T>(key: string, fallback: T) {
  const [value, set] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  });
  function update(next: T) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* preference stays in memory */
    }
  }
  return [value, update] as const;
}

function ServiceIcon({ service }: { service: Service }) {
  return service.icon ? (
    <img
      className={"logo service-logo-" + service.id}
      src={import.meta.env.BASE_URL + service.icon}
      alt=""
    />
  ) : (
    <Globe className="logo" />
  );
}

function ServiceGrid({
  service,
  select,
}: Pick<NumberState, "service" | "select">) {
  return (
    <div className="grid number-grid">
      {numberServices.map((item) => (
        <button
          key={item.id}
          aria-pressed={item.id === service}
          className={item.id === service ? "active" : ""}
          onClick={() => select(item.id)}
        >
          <ServiceIcon service={item} />
          {item.name}
        </button>
      ))}
    </div>
  );
}

function CountryRows({
  rows,
  state,
}: {
  rows: SampleNumber[];
  state: NumberState;
}) {
  if (!rows.length) return <p>کشوری مطابق فیلتر پیدا نشد.</p>;
  return (
    <div className="country-list">
      {rows.map((item) => {
        const favorite = state.favorites.includes(item.id);
        return (
          <article className="row number-row" key={item.id}>
            <button
              className="number-country"
              onClick={() => state.inspect(item)}
            >
              <span aria-hidden="true" className="flag">
                {item.flag}
              </span>
              <span>
                <strong>{item.name}</strong>
                <small>
                  {item.service.name} · <bdi>+{fa(item.dial)}</bdi> ·{" "}
                  {fa(item.stock)} عدد
                </small>
              </span>
              <bdi className="number-price">{money(item.price)}</bdi>
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              className="favorite-button"
              aria-label={"علاقه‌مندی " + item.name + " " + item.service.name}
              aria-pressed={favorite}
              onClick={() => state.favorite(item.id)}
            >
              <Heart size={18} fill={favorite ? "currentColor" : "none"} />
            </button>
          </article>
        );
      })}
    </div>
  );
}

export function NumberCatalog({
  store,
  state,
  openStore,
}: {
  store: boolean;
  state: NumberState;
  openStore: () => void;
}) {
  const [query, setQuery] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState("low");
  const term = searchKey(query);
  const rows = sampleNumbers.filter((item) => {
    if (!store || (!term && !favoritesOnly))
      return item.service.id === state.service;
    if (favoritesOnly && !state.favorites.includes(item.id)) return false;
    return (
      !term ||
      searchKey(
        [
          item.name,
          item.code,
          item.dial,
          "+" + item.dial,
          item.service.name,
          item.service.id,
        ].join(" "),
      ).includes(term)
    );
  });
  if (store)
    rows.sort((a, b) =>
      sort === "stock"
        ? b.stock - a.stock
        : sort === "high"
          ? b.price - a.price
          : a.price - b.price,
    );
  function select(service: Service["id"]) {
    state.select(service);
    setQuery("");
    setFavoritesOnly(false);
  }

  return (
    <section className="number-catalog" aria-label="شماره مجازی">
      {store ? (
        <>
          <div className="number-search">
            <Search aria-hidden="true" size={18} />
            <input
              aria-label="جستجوی کشور، کد یا سرویس"
              placeholder="جستجوی کشور، کد یا سرویس"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              aria-label="فقط علاقه‌مندی‌ها"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly(!favoritesOnly)}
            >
              <Heart size={20} fill={favoritesOnly ? "currentColor" : "none"} />
            </button>
          </div>
          <h2 className="number-heading">برای کدام سرویس؟</h2>
        </>
      ) : (
        <h2 className="number-heading">
          <Smartphone size={18} /> شماره مجازی <i />
          <button onClick={openStore}>
            مشاهده همه <ChevronLeft size={14} />
          </button>
        </h2>
      )}
      <ServiceGrid service={state.service} select={select} />
      {store && (
        <h2 className="number-heading">
          نوع شماره <i />
          <small>اجارهٔ نمونه · {fa(rentalMinutes)} دقیقه</small>
        </h2>
      )}
      <h2 className="number-heading">
        <Flag size={18} /> کشورها <i />
        {store ? (
          <select
            aria-label="مرتب‌سازی"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="low">ارزان‌ترین</option>
            <option value="high">گران‌ترین</option>
            <option value="stock">بیشترین موجودی</option>
          </select>
        ) : (
          <small>
            {numberServices.find((s) => s.id === state.service)?.name}
          </small>
        )}
      </h2>
      <p className="number-note">موجودی و قیمت نمونه‌اند. خرید غیرفعال است.</p>
      <CountryRows rows={store ? rows : rows.slice(0, 3)} state={state} />
    </section>
  );
}

export function WalletCard({
  wallet,
  hidden,
  toggle,
  showWallet,
}: {
  wallet: AccountView["wallet"] | undefined;
  hidden: boolean;
  toggle: () => void;
  showWallet: () => void;
}) {
  return (
    <>
      <article className="hero production-wallet">
        <div className="art" aria-hidden="true" />
        <div className="line">
          <Wallet size={18} /> موجودی کیف پول
          {wallet && (
            <button
              aria-label={hidden ? "نمایش موجودی" : "پنهان‌کردن موجودی"}
              onClick={toggle}
            >
              {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
        </div>
        <strong>
          {wallet
            ? hidden
              ? "••••••"
              : money(wallet.balance)
            : wallet === null
              ? "کیف پول پیدا نشد"
              : "—"}
        </strong>
      </article>
      <div className="actions wallet-actions">
        <button className="primary" disabled aria-describedby="topup-status">
          <Plus size={18} /> افزایش موجودی
        </button>
        <button onClick={showWallet}>
          <List size={18} /> تراکنش‌ها
        </button>
      </div>
      <small id="topup-status">
        مسیر فعال شارژ ربات برای این نسخه تأیید نشده است.
      </small>
    </>
  );
}

export function Transactions({
  wallet,
}: {
  wallet: NonNullable<AccountView["wallet"]>;
}) {
  const [since, setSince] = useState("");
  const [minimum, setMinimum] = useState("");
  const transactions = wallet.transactions;
  if (!Array.isArray(transactions)) return <p>تراکنش‌ها در دسترس نیستند.</p>;
  const rows = transactions.filter(
    (t) =>
      (!since || t.at >= new Date(since + "T00:00:00").getTime()) &&
      (!/^\d+$/.test(minimum) ||
        (BigInt(t.deltaToman) < 0n
          ? -BigInt(t.deltaToman)
          : BigInt(t.deltaToman)) >= BigInt(minimum)),
  );
  return (
    <section id="wallet-transactions" tabIndex={-1}>
      <h2>تراکنش‌ها</h2>
      <div className="actions transaction-filters">
        <label>
          از تاریخ
          <input
            type="date"
            value={since}
            onChange={(e) => setSince(e.target.value)}
          />
        </label>
        <label>
          حداقل مبلغ (تومان)
          <input
            inputMode="numeric"
            value={minimum}
            onChange={(e) =>
              setMinimum(searchKey(e.target.value).replace(/[^0-9]/g, ""))
            }
          />
        </label>
      </div>
      {!rows.length && (
        <p>
          {transactions.length
            ? "تراکنشی مطابق فیلتر پیدا نشد."
            : "گردشی ثبت نشده است."}
        </p>
      )}
      {rows.map((transaction, index) => (
        <article className="row" key={transaction.reference + ":" + index}>
          <span>
            <bdi>{transaction.reference}</bdi>
            <small>{date(transaction.at)}</small>
          </span>
          <bdi>{money(transaction.deltaToman)}</bdi>
        </article>
      ))}
    </section>
  );
}

export function DetailsDialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet production-details"
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button autoFocus aria-label="بستن" onClick={close}>
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}

export function SupportLink({ label = false }: { label?: boolean }) {
  return (
    <a
      className="production-support"
      href={supportUrl}
      aria-label="پشتیبانی ربات"
    >
      <Headset size={18} />
      {label && "پشتیبانی"}
    </a>
  );
}
