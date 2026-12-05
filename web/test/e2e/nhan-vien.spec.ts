import { expect, test } from "@playwright/test";
import { createOrderViaApi, db, login } from "./helpers";

test("nhân viên: tìm đơn theo mã → đổi trạng thái → tải lại vẫn giữ", async ({ page, baseURL }) => {
  const { code } = await createOrderViaApi(baseURL!, [{ productId: 4, size: "L", qty: 1 }]);   // Trà đào cam sả L

  await login(page, "quanly");
  await page.goto("/don-hang");
  await page.locator("#ma").fill(code);
  await page.getByRole("button", { name: "Lọc" }).click();
  const row = page.getByRole("row").filter({ hasText: code });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Chờ pha");
  await expect(row).toContainText("51.000đ");

  await page.goto("/quay-pha");
  const card = (col: string) => page.getByRole("region", { name: col }).getByRole("listitem").filter({ hasText: code });
  await card("Chờ pha").getByRole("button", { name: "Nhận" }).click();
  await expect(card("Đang pha")).toBeVisible();

  await page.reload();
  await expect(card("Đang pha")).toBeVisible();
  await expect(card("Chờ pha")).toHaveCount(0);

  await page.goto(`/don-hang?ma=${code}`);
  await expect(page.getByRole("row").filter({ hasText: code })).toContainText("Đang pha");
  expect((await db.query("SELECT status FROM orders WHERE code = $1", [code])).rows[0].status).toBe("preparing");
});
