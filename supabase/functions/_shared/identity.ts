// Validate only raw Telegram initData supplied to a trusted server.
// This authenticates a Telegram ID, never an admin role or wallet.
async function hmac(secret: Uint8Array<ArrayBuffer>, data: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    secret,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data)),
  );
}
export async function telegramId(
  raw: string,
  token: string,
  now = Math.floor(Date.now() / 1000),
) {
  const params = new URLSearchParams(raw);
  const hash = params.get("hash") || "";
  const time = Number(params.get("auth_date"));
  if (
    !token ||
    !Number.isSafeInteger(time) ||
    time > now + 30 ||
    time < now - 3600 ||
    !/^([a-f0-9]{2}){32}$/.test(hash) ||
    new Set(params.keys()).size !== params.size
  )
    throw Error("Invalid launch");
  params.delete("hash");
  params.sort();
  const data = Array.from(params, ([k, v]) => k + "=" + v).join("\n");
  const secret = await hmac(new TextEncoder().encode("WebAppData"), token);
  const key = await crypto.subtle.importKey(
    "raw",
    secret,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(hash.match(/../g)!, (v) => parseInt(v, 16)),
      new TextEncoder().encode(data),
    ))
  )
    throw Error("Invalid identity");
  const id = JSON.parse(params.get("user") || "{}").id;
  if (!Number.isSafeInteger(id) || id <= 0) throw Error("Missing identity");
  return id as number;
}
