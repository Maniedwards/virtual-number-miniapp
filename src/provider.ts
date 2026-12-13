import { read } from "./storage";
import { initial } from "./pricing";
import {
  catalog,
  settle,
  type Order,
  type Product,
  type RequestQuote,
} from "./commerce";
import { fixture, offers } from "./fixtures";
export { names, countries } from "./fixtures";
export type { Order } from "./commerce";
export function cost(p: Product) {
  return p.cost;
}
export function settings() {
  return read("pricing", initial);
}
export interface Provider {
  catalog(): Promise<ReturnType<typeof catalog>>;
  reserve(input: RequestQuote, balance: bigint): Promise<Order>;
}
export function currentCatalog() {
  return catalog(
    read("catalog", fixture),
    settings(),
    read<Order[]>("orders", []),
  );
}
export const mock: Provider = {
  async catalog() {
    return currentCatalog();
  },
  async reserve(input, balance) {
    return settle(
      input,
      read("catalog", fixture),
      settings(),
      read("offers", offers),
      read<Order[]>("orders", []),
      balance,
    );
  },
};
