import { describe, it } from "vitest";

/**
 * Yêu cầu 1 (API menu: món đang bán, tìm theo tên, lọc danh mục).
 * Repo KHÔNG có API menu: danh sách món chỉ được render phía server ở màn POS /ban-hang
 * (tìm kiếm + lọc danh mục chạy ở client). Phần này được kiểm bằng Playwright: test/e2e/dat-mon.spec.ts.
 */
describe("API menu", () => {
  it.todo("GET /api/menu trả món đang bán — chưa có route trong repo");
  it.todo("GET /api/menu?q=bạc tìm theo tên — chưa có route trong repo");
  it.todo("GET /api/menu?category=Trà lọc danh mục — chưa có route trong repo");
});
