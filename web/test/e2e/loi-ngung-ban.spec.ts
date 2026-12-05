import { expect, test } from "@playwright/test";
import { db, login, productTile } from "./helpers";

const TRA_VAI = 5;

test.afterEach(async () => { await db.query("UPDATE products SET active = true WHERE id = $1", [TRA_VAI]); });

test("món bị tắt bán sau khi đã vào giỏ → báo lỗi, giữ nguyên giỏ, không tạo đơn", async ({ page }) => {
  await login(page, "thungan1");
  const cart = page.getByTestId("cart");
  const total = page.getByTestId("cart-total");

  await productTile(page, "Trà vải").click();
  await productTile(page, "Bạc xỉu").click();
  await expect(total).toHaveText("77.000đ");

  await db.query("UPDATE products SET active = false WHERE id = $1", [TRA_VAI]);   // quản lý tắt bán
  const before = (await db.query("SELECT count(*)::int AS n FROM orders")).rows[0].n;

  await page.getByRole("combobox", { name: "Thanh toán" }).selectOption("transfer");
  await page.getByRole("button", { name: "Thanh toán", exact: true }).click();

  await expect(page.getByText(/ngừng bán/)).toBeVisible();
  await expect(page).toHaveURL(/ban-hang/);
  await expect(cart.getByRole("listitem")).toHaveCount(2);
  await expect(cart).toContainText("Trà vải");
  await expect(cart).toContainText("Bạc xỉu");
  await expect(total).toHaveText("77.000đ");
  expect((await db.query("SELECT count(*)::int AS n FROM orders")).rows[0].n).toBe(before);
});
