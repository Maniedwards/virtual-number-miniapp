import {
  Sparkles,
  Package,
  Cloud,
  PenTool,
  Video,
  Image as Picture,
  ChevronLeft,
} from "lucide-react";
import type { Good, Item } from "./commerce";
import { money } from "./ui";
export function Mark({ good, index = 0 }: { good?: Good; index?: number }) {
  const Icon =
    [Sparkles, Picture, Video, Cloud, PenTool, Package][index % 6] ?? Package;
  return good?.logo ? (
    <img className="logo" src={good.logo} alt="" />
  ) : (
    <span className="glyph">
      <Icon size={24} />
    </span>
  );
}
export function popular(items: Item[]) {
  const groups = new Map<string, Item>();
  for (const p of items.filter((p) => !p.prefix)) {
    const prior = groups.get(p.group);
    if (
      !prior ||
      (!prior.stock && p.stock) ||
      (!!prior.stock === !!p.stock && BigInt(prior.price) > BigInt(p.price))
    )
      groups.set(p.group, p);
  }
  return [...groups.values()];
}
export type Browse = { items: Item[]; goods: Good[]; open: (p: Item) => void };
export function Carousel({ items, goods, open }: Browse) {
  return (
    <div className="rail">
      {popular(items).map((p) => (
        <button className="tile" key={p.group} onClick={() => open(p)}>
          <Mark
            index={goods.findIndex((g) => g.id === p.group)}
            good={goods.find((g) => g.id === p.group)}
          />
          <b>{p.name}</b>
          <small>
            {p.duration} · {p.stock ? "موجود" : "ناموجود"}
          </small>
          <b>از {money(p.price)}</b>
          <span>
            جزئیات <ChevronLeft size={16} />
          </span>
        </button>
      ))}
    </div>
  );
}
