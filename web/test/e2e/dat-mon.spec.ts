import { expect, test } from "@playwright/test";
import { db, login, productTile } from "./helpers";

/** Luồng đặt món (chạy trên Chromium desktop + điện thoại). Màn đặt món của repo là POS /ban-hang do thu ngân thao tác. */
test.describe("Đặt món @dat-mon", () => {
  test.beforeEach(async ({ page }) => {
    // Bản chạy thật là http (không phải secure context) → trình duyệt KHÔNG có crypto.randomUUID.
    // 127.0.0.1 của test lại là secure context, nên xóa đi để giả lập đúng môi trường thật.
    await page.addInitScript(() => { delete (Crypto.prototype as { randomUUID?: unknown }).randomUUID; });
    await login(page, "thungan1");
    await expect(page).toHaveURL(/ban-hang/);
  });

  test("menu: chỉ hiện món đang bán, tìm theo tên, lọc danh mục", async ({ page }) => {
    await expect(productTile(page, "Bạc xỉu")).toBeVisible();
    await expect(productTile(page, "Sinh tố bơ")).toHaveCount(0);           // đã ngừng bán

    await page.getByRole("textbox", { name: "Tìm món" }).fill("bạc");
    await expect(productTile(page, "Bạc xỉu")).toBeVisible();
    await expect(productTile(page, "Trà vải")).toHaveCount(0);

    await page.getByRole("textbox", { name: "Tìm món" }).fill("");
    await page.getByRole("button", { name: "Trà", exact: true }).click();
    await expect(productTile(page, "Trà vải")).toBeVisible();
    await expect(productTile(page, "Trà đào cam sả")).toBeVisible();
    await expect(productTile(page, "Bạc xỉu")).toHaveCount(0);
  });

  test("thêm món → đổi số lượng → đúng tổng → thanh toán → thấy mã đơn, giỏ trống", async ({ page }) => {
    const cart = page.getByTestId("cart");
    const total = page.getByTestId("cart-total");

    await productTile(page, "Bạc xỉu").click();
    await expect(total).toHaveText("35.000đ");
    await cart.getByRole("button", { name: "Thêm", exact: true }).click();          // 2 ly
    await expect(cart.getByRole("spinbutton", { name: "Số lượng" })).toHaveValue("2");
    await expect(total).toHaveText("70.000đ");

    await productTile(page, "Cà phê sữa đá").click();
    await expect(total).toHaveText("99.000đ");
    await cart.getByRole("spinbutton", { name: "Số lượng" }).nth(1).fill("3");     // gõ số lượng
    await expect(total).toHaveText("157.000đ");                                   // 70.000 + 3 × 29.000

    await page.getByRole("combobox", { name: "Nguồn đơn" }).selectOption("counter_1");
    await page.getByRole("combobox", { name: "Thanh toán" }).selectOption("cash");
    await page.getByRole("button", { name: "Thanh toán", exact: true }).click();

    await expect(page).toHaveURL(/\/hoa-don\/CP-\d{6}-\d{4}$/);
    const code = decodeURIComponent(page.url().split("/hoa-don/")[1]);
    await expect(page.getByText(code, { exact: true })).toBeVisible();

    const o = await db.query("SELECT total, payment_method, status FROM orders WHERE code = $1", [code]);
    expect(o.rows[0]).toEqual({ total: 157000, payment_method: "cash", status: "pending" });

    await page.getByRole("link", { name: "+ Đơn mới" }).click();
    await expect(page).toHaveURL(/ban-hang/);
    await expect(page.getByText("Chạm vào món để thêm vào đơn")).toBeVisible();
    await expect(total).toHaveText("0đ");
  });
});
