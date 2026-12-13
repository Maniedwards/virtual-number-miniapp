import { accountRoute } from "./fixture-read.mjs";
import { endpoint } from "./sandbox.mjs";
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdtempSync,
  statSync,
} from "node:fs";
import { extname } from "node:path";
import { gzipSync } from "node:zlib";
import { tmpdir } from "node:os";
const dir = mkdtempSync(tmpdir() + "/mdln-");
const pin = randomBytes(12).toString("hex");
writeFileSync(dir + "/admin-code", pin, { mode: 0o600 });
const sessions = new Map();
const sandbox = endpoint(dir + "/sandbox.sqlite");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const files = new Map();
for (const file of readdirSync("dist-stage", { recursive: true })) {
  if (!types[extname(file)] || !statSync("dist-stage/" + file).isFile())
    continue;
  const raw = readFileSync("dist-stage/" + file);
  files.set("/" + file, {
    raw,
    type: types[extname(file)],
    zip: gzipSync(raw),
  });
}
if (!files.get("/index.html").raw.includes("mdln-staging"))
  throw Error("Run npm run staging");
const login = `<!doctype html><html lang="fa" dir="rtl"><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>MDLN</title><style>body{background:#f1f2fa;color:#15152e;font:16px Tahoma}form{margin:15vh auto;width:min(80%,360px);background:#f7f8fe;box-shadow:6px 10px 24px #7563a840;padding:24px;border-radius:24px}input,button{box-sizing:border-box;width:100%;padding:14px;border:0;border-radius:16px;margin:12px 0}button{background:#7545f5;color:white}</style><form method=post action="/admin"><h2>MDLN · مدیریت آزمایشی</h2><label>کد دسترسی<input dir=ltr name=code type=password required autocomplete=off></label><button>ورود</button></form>`;
createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self'; img-src 'self' data:; form-action 'self'; base-uri 'none'; style-src 'self' 'unsafe-inline'; object-src 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  const token = req.headers.cookie?.match(
    /(?:^|; *)mdln_stage=([a-f0-9]+)/,
  )?.[1];
  const allowed = sessions.get(token) > Date.now();
  if (path === "/fixture/account") return accountRoute(req, res);
  if (path.startsWith("/sandbox/"))
    return sandbox(req, res, path.slice(9), allowed);
  if (req.method === "POST" && path === "/admin") {
    let body = "";
    try {
      for await (const part of req) {
        body += part;
        if (body.length > 256) return res.writeHead(413).end();
      }
    } catch {
      return res.destroy();
    }
    const code = Buffer.from(new URLSearchParams(body).get("code") || "");
    if (code.length !== pin.length || !timingSafeEqual(code, Buffer.from(pin)))
      return res
        .writeHead(403, { "Content-Type": types[".html"] })
        .end(login + "<center>کد نادرست است</center>");
    const key = randomBytes(32).toString("hex");
    for (const [k, expiry] of sessions)
      if (expiry <= Date.now()) sessions.delete(k);
    sessions.set(key, Date.now() + 3600000);
    return res
      .writeHead(303, {
        Location: "/admin",
        "Set-Cookie":
          "mdln_stage=" +
          key +
          "; Path=/; SameSite=Strict; HttpOnly; Max-Age=3600; Secure",
      })
      .end();
  }
  if (req.method !== "GET" && req.method !== "HEAD")
    return res.writeHead(405).end();
  if (path === "/admin" && !allowed)
    return res.writeHead(200, { "Content-Type": types[".html"] }).end(login);
  if (path.startsWith("/assets/Admin-") && !allowed)
    return res.writeHead(403).end();
  const file = files.get(
    path === "/account" || path === "/" || path === "/admin"
      ? "/index.html"
      : path,
  );
  if (!file) return res.writeHead(404).end();
  if (path.startsWith("/assets/") && !path.startsWith("/assets/Admin-"))
    res.setHeader("Cache-Control", "private, max-age=3600, immutable");
  const gzip = req.headers["accept-encoding"]?.includes("gzip");
  if (gzip) res.setHeader("Content-Encoding", "gzip");
  res
    .writeHead(200, { "Content-Type": file.type, Vary: "Accept-Encoding" })
    .end(gzip ? file.zip : file.raw);
}).listen(Number(process.env.PREVIEW_PORT || 3000), "0.0.0.0", () =>
  console.log(
    "MDLN sandbox " +
      (process.env.PREVIEW_PORT || 3000) +
      " · private code file " +
      dir +
      "/admin-code",
  ),
);
