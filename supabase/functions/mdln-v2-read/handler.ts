import { readOwn } from "../../../scripts/account.ts";
import type { ReadSource } from "../../../src/midline.ts";

type Product = {
  id: string;
  title: string;
  description: string;
  price: string;
};
export function createHandler(config: {
  origin: string;
  secret: string;
  source: ReadSource;
  catalog: () => Promise<Product[]>;
}) {
  return async (request: Request): Promise<Response> => {
    const headers = {
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": config.origin,
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      Vary: "Origin",
    };
    const reply = (status: number, body: unknown) =>
      Response.json(body, { status, headers });
    if (request.headers.get("Origin") !== config.origin) return reply(403, {});
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (request.method !== "POST") return reply(405, {});
    if (!request.headers.get("Content-Type")?.startsWith("application/json"))
      return reply(415, {});
    let body;
    try {
      const reader = request.body?.getReader();
      if (!reader) return reply(400, {});
      const decoder = new TextDecoder();
      let raw = "";
      let bytes = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 16000) {
          await reader.cancel();
          return reply(413, {});
        }
        raw += decoder.decode(value, { stream: true });
      }
      body = JSON.parse(raw + decoder.decode());
    } catch {
      return reply(400, {});
    }
    if (typeof body?.initData !== "string" || !body.initData)
      return reply(401, {});
    const result = await readOwn(body.initData, config.secret, config.source);
    if (!result.view) return reply(result.status, {});
    let products: Product[] | null = null;
    try {
      products = await config.catalog();
      if (
        products.some(
          (p) => !/^\d+$/.test(p.price) || typeof p.price !== "string",
        )
      )
        products = null;
    } catch {
      // Preserve account access during a catalog outage.
    }
    return reply(200, { account: result.view, products });
  };
}
