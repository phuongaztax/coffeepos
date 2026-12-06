import { expect, type Page } from "@playwright/test";
import { testPool } from "../support/test-db";

export const db = testPool();

export async function login(page: Page, username: string) {
  await page.goto("/dang-nhap");
  await page.locator("#username").fill(username);
  await page.locator("#password").fill("coffee123");
  await page.getByRole("button", { name: /đăng nhập/i }).click();
  await expect(page).not.toHaveURL(/dang-nhap/);
}

/** Ô món trên lưới menu (tên nút bắt đầu bằng tên món, khác nút "Xóa <món>" trong giỏ). */
export const productTile = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${name}\\s`) });

export async function createOrderViaApi(baseURL: string, items: object[]) {
  const login = await fetch(`${baseURL}/api/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "thungan1", password: "coffee123" }) });
  const { token } = await login.json();
  const r = await fetch(`${baseURL}/api/orders`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ source: "counter_2", paymentMethod: "transfer", items }),
  });
  expect(r.status).toBe(201);
  const o = (await r.json()) as { id: string; code: string; total: number };
  // REQ-011: đơn chuyển khoản chỉ vào Quầy pha khi đã nhận tiền → coi như khách đã trả
  await db.query("UPDATE orders SET payment_status = 'paid', paid_at = now() WHERE id = $1", [o.id]);
  return o;
}
