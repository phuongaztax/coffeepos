/** REQ-011: thanh toán chuyển khoản VietQR, nhận kết quả từ webhook SePay (giả lập). Kỹ thuật: chuyển trạng thái. */
import { expect, test } from "@playwright/test";
import { TEST_PAYMENT_ENV } from "../support/test-db";
import { db, login, productTile } from "./helpers";

let sepayId = Date.now(); // id riêng mỗi lần chạy: desktop và điện thoại dùng chung DB test, id trùng sẽ bị coi là SePay gửi lại
async function guiWebhook(baseURL: string, content: string, transferAmount: number) {
  const r = await fetch(`${baseURL}/api/sepay/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Apikey ${TEST_PAYMENT_ENV.SEPAY_WEBHOOK_KEY}` },
    body: JSON.stringify({
      id: ++sepayId, gateway: "TestBank", transactionDate: "2026-12-06 08:00:00", accountNumber: TEST_PAYMENT_ENV.BANK_ACCOUNT_NO,
      code: null, content, transferType: "in", transferAmount, accumulated: 0, subAccount: null, referenceCode: "FT1", description: content,
    }),
  });
  expect(r.status).toBe(200);
}

async function banMotLyChuyenKhoan(page: import("@playwright/test").Page) {
  await login(page, "thungan1");
  await productTile(page, "Bạc xỉu").click();
  await page.getByRole("combobox", { name: "Nguồn đơn" }).selectOption("counter_1");
  await page.getByRole("combobox", { name: "Thanh toán" }).selectOption("transfer");
  await page.getByRole("button", { name: "Thanh toán", exact: true }).click();
  await expect(page).toHaveURL(/\/hoa-don\/CP-\d{6}-\d{4}$/);
  return decodeURIComponent(page.url().split("/hoa-don/")[1]);
}

test.describe("Chuyển khoản VietQR @dat-mon", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => { delete (Crypto.prototype as { randomUUID?: unknown }).randomUUID; });
  });

  test("hiện mã QR → SePay báo tiền về → màn hình tự đổi 'Đã nhận tiền', đơn vào Quầy pha", async ({ page, baseURL }) => {
    const code = await banMotLyChuyenKhoan(page);
    const ref = code.replaceAll("-", "");

    const qr = page.getByRole("region", { name: "Chuyển khoản" });
    await expect(qr.getByRole("img", { name: "Mã VietQR" })).toBeVisible();
    await expect(qr.getByText("35.000đ")).toBeVisible();
    await expect(qr.getByText(ref, { exact: true })).toBeVisible();
    await expect(qr.getByText(TEST_PAYMENT_ENV.BANK_ACCOUNT_NO)).toBeVisible();
    await expect(qr.getByText(/Còn \d+:\d\d/)).toBeVisible();

    // chưa trả tiền → chưa vào Quầy pha
    const board = await page.context().newPage();
    await board.goto("/quay-pha");
    await expect(board.getByText(code)).toHaveCount(0);

    await guiWebhook(baseURL!, `MBVCB.1.${ref}.chuyen khoan`, 35000);
    await page.bringToFront();   // máy thu ngân để màn hóa đơn ở trước khi khách quét
    await expect(page.getByText("Đã nhận tiền")).toBeVisible({ timeout: 5000 });
    await expect(qr.getByRole("img", { name: "Mã VietQR" })).toHaveCount(0);

    await board.reload();
    await expect(board.getByText(code)).toBeVisible();
  });

  test("thu ngân hủy đơn đang chờ chuyển khoản", async ({ page }) => {
    const code = await banMotLyChuyenKhoan(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Hủy đơn" }).click();
    await expect(page.getByText("Đã hủy").first()).toBeVisible();
    const { rows } = await db.query("SELECT status FROM orders WHERE code = $1", [code]);
    expect(rows[0].status).toBe("cancelled");
  });

  test("quá 10 phút chưa có tiền → đơn tự hủy, màn hình báo hết hạn", async ({ page }) => {
    const code = await banMotLyChuyenKhoan(page);
    await db.query("UPDATE orders SET created_at = now() - interval '11 minutes' WHERE code = $1", [code]);
    await expect(page.getByText(/hết hạn/i).first()).toBeVisible({ timeout: 5000 });
    const { rows } = await db.query("SELECT status, payment_status FROM orders WHERE code = $1", [code]);
    expect(rows[0]).toEqual({ status: "cancelled", payment_status: "expired" });
  });
});

test("quản lý duyệt giao dịch chuyển thiếu ở màn Đối soát", async ({ page, baseURL }) => {
  const code = await banMotLyChuyenKhoan(page);
  const ref = code.replaceAll("-", "");
  await guiWebhook(baseURL!, ref, 30000);
  await expect(page.getByText(/thiếu 5\.000đ/)).toBeVisible({ timeout: 5000 });

  await page.context().clearCookies();
  await login(page, "quanly");
  await page.goto("/doi-soat");
  const canXuLy = page.getByRole("region", { name: "Giao dịch cần xử lý" });
  const row = canXuLy.getByRole("row").filter({ hasText: ref });
  await expect(row).toContainText("30.000đ");
  await expect(row).toContainText(/thiếu 5\.000đ/);
  page.once("dialog", (d) => d.accept());
  await row.getByRole("button", { name: `Xác nhận đơn ${code}` }).click();
  await expect(canXuLy.getByRole("row").filter({ hasText: ref })).toHaveCount(0);

  const { rows } = await db.query("SELECT payment_status FROM orders WHERE code = $1", [code]);
  expect(rows[0].payment_status).toBe("paid");
});
