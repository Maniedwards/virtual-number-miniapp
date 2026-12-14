import postgres from "npm:postgres@3.4.7";
import { midlineAccountSource } from "../../../scripts/midline-account.ts";
import { createHandler } from "./handler.ts";

const database = Deno.env.get("MDLN_READ_DATABASE_URL");
const secret = Deno.env.get("MDLN_TELEGRAM_BOT_TOKEN");
if (!database || !secret)
  throw Error("MDLN read service configuration missing");
const sql = postgres(database, {
  ssl: "verify-full",
  max: 2,
  prepare: false,
  connect_timeout: 5,
  idle_timeout: 15,
});
Deno.serve(
  createHandler({
    origin: "https://mdln.ir",
    secret,
    source: midlineAccountSource(async (statement, [key]) => {
      const [row] = await sql.unsafe(statement, [key]);
      return (
        (row as unknown as Awaited<
          ReturnType<
            import("../../../scripts/midline-account.ts").ReadAccountRows
          >
        >) ?? null
      );
    }),
    catalog: async () => {
      if (Deno.env.get("MDLN_CATALOG_PRICE_UNIT") !== "TOMAN")
        throw Error("Catalog unit has not been confirmed");
      return await sql<
        { id: string; title: string; description: string; price: string }[]
      >`
      select id::text, title, coalesce(description,'') as description, price::text
      from public.products
      where is_active is true and price >= 0
      order by sort_order, id
      limit 100
    `;
    },
  }),
);
