/** REQ-010: sửa tên, nhóm món. Kỹ thuật: phân vùng (hợp lệ / trống / trùng), quyền theo vai. */
import { expect, test } from "@playwright/test";
import { db, login, productTile } from "./helpers";

const rowOf = (page: import("@playwright/test").Page, name: string) =>
  // ô Món của chủ quán có thêm nút "Sửa tên <món>" → tên ô = "<món>" hoặc "<món> Sửa tên <món>"
  page.getByRole("row").filter({ has: page.getByRole("cell", { name: new RegExp(`^${name}( Sửa tên .*)?$`) }) });

test.describe("Sửa tên món", () => {
  test.afterEach(async () => {
    await db.query("UPDATE products SET name = 'Bạc xỉu', category = 'Cà phê' WHERE id = 1");
  });

  test("chủ quán sửa tên + nhóm → bảng Sản phẩm và màn Bán hàng hiện tên mới, giá giữ nguyên", async ({ page }) => {
    await login(page, "chuquan");
    await page.goto("/san-pham");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Sửa tên Bạc xỉu" }).click();
    await page.getByLabel("Tên mới cho Bạc xỉu").fill("  Bạc xỉu nóng  ");
    await page.getByLabel("Nhóm mới cho Bạc xỉu").fill("Cà phê nóng");
    await page.getByRole("button", { name: "Lưu tên" }).click();

    await expect(rowOf(page, "Bạc xỉu nóng")).toBeVisible();
    await expect(rowOf(page, "Bạc xỉu nóng")).toContainText("Cà phê nóng");
    const { rows } = await db.query("SELECT name, category, price FROM products WHERE id = 1");
    expect(rows).toEqual([{ name: "Bạc xỉu nóng", category: "Cà phê nóng", price: 35000 }]);

    await page.goto("/ban-hang");
    await expect(productTile(page, "Bạc xỉu nóng")).toContainText("35.000");
  });

  test("tên trống hoặc trùng món khác → báo lỗi, DB không đổi", async ({ page }) => {
    await login(page, "chuquan");
    await page.goto("/san-pham");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Sửa tên Bạc xỉu" }).click();

    await page.getByLabel("Tên mới cho Bạc xỉu").fill("   ");
    await page.getByRole("button", { name: "Lưu tên" }).click();
    await expect(page.getByText("Nhập tên món")).toBeVisible();

    await page.getByLabel("Tên mới cho Bạc xỉu").fill("Trà vải");
    await page.getByRole("button", { name: "Lưu tên" }).click();
    await expect(page.getByText('Đã có món "Trà vải"')).toBeVisible();

    const { rows } = await db.query("SELECT name FROM products WHERE id = 1");
    expect(rows[0].name).toBe("Bạc xỉu");
  });

  for (const user of ["thungan1", "quanly"]) {
    test(`${user} không thấy nút sửa tên`, async ({ page }) => {
      await login(page, user);
      await page.goto("/san-pham");
      await expect(rowOf(page, "Bạc xỉu")).toBeVisible();
      await expect(page.getByRole("button", { name: /^Sửa tên/ })).toHaveCount(0);
    });
  }
});
