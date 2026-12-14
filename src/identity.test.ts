import { test, expect } from "vitest";
import { telegramId } from "../supabase/functions/_shared/identity";
import { createHmac, randomUUID } from "node:crypto";
test("signed launch, tamper, duplicate and expiry", async () => {
  const key = randomUUID();
  const secret = createHmac("sha256", "WebAppData").update(key).digest();
  const hash = createHmac("sha256", secret)
    .update('auth_date=1000\nuser={"id":123}')
    .digest("hex");
  const raw = 'user={"id":123}&auth_date=1000&hash=' + hash;
  expect(await telegramId(raw, key, 1000)).toBe(123);
  await expect(
    telegramId(raw.replace("123", "456"), key, 1000),
  ).rejects.toThrow();
  await expect(telegramId(raw + "&user=x", key, 1000)).rejects.toThrow();
  await expect(telegramId(raw, key, 1400)).rejects.toThrow();
});
