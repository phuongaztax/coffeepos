import zlib from "node:zlib";
import { expect, test } from "@playwright/test";
import { db, login, productTile } from "./helpers";

// Tạo PNG hợp lệ (ảnh màu nâu 1200×900) — trình duyệt sẽ thu nhỏ về 800px rồi gửi JPEG
function taoPng(w: number, h: number) {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; // 8 bit, RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, Buffer.from([0x8b, 0x5a, 0x2b]))]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}
const PNG = taoPng(1200, 900);

test.describe("Ảnh sản phẩm", () => {
  test.afterEach(async () => { await db.query("DELETE FROM product_images"); });

  test("chủ quán tải ảnh → hiện ở Sản phẩm và ô món Bán hàng → xóa ảnh", async ({ page }) => {
    await login(page, "chuquan");
    await page.goto("/san-pham");
    await page.waitForLoadState("networkidle");   // chờ React gắn sự kiện (hydrate) rồi mới chọn file
    await page.getByLabel("Tải ảnh Bạc xỉu").setInputFiles({ name: "bac-xiu.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("img", { name: "Ảnh Bạc xỉu" })).toBeVisible();

    // trình duyệt đã thu nhỏ (1200×900 → 800×600) và chuyển sang JPEG trước khi gửi
    const { rows } = await db.query("SELECT mime FROM product_images WHERE product_id = 1");
    expect(rows).toEqual([{ mime: "image/jpeg" }]);
    expect(await page.getByRole("img", { name: "Ảnh Bạc xỉu" }).evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight])).toEqual([800, 600]);

    await page.goto("/ban-hang");
    const img = productTile(page, "Bạc xỉu").locator("img");
    await expect(img).toBeVisible();
    expect(await img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);   // ảnh tải được thật
    await expect(productTile(page, "Cà phê sữa đá").locator("img")).toHaveCount(0);           // món chưa có ảnh vẫn bình thường

    await page.goto("/san-pham");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Xóa ảnh Bạc xỉu" }).click();
    await expect(page.getByRole("img", { name: "Ảnh Bạc xỉu" })).toHaveCount(0);
  });

  test("thu ngân thấy bảng Sản phẩm nhưng không có nút tải ảnh", async ({ page }) => {
    await login(page, "thungan1");
    await page.goto("/san-pham");
    await expect(page.getByRole("cell", { name: "Bạc xỉu" })).toBeVisible();
    await expect(page.getByLabel("Tải ảnh Bạc xỉu")).toHaveCount(0);
  });
});
