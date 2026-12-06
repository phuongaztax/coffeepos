/**
 * REQ-009: ảnh sản phẩm. Kỹ thuật: phân vùng tương đương (loại file, vai), giá trị biên (1MB).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { api, db, tokenOf } from "../support/api";

const BAC_XIU = 1;
const KHONG_CO = 9999;
// PNG 1×1 hợp lệ
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 1)]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x20, 0, 0, 0]), Buffer.from("WEBPVP8 "), Buffer.alloc(40, 1)]);
const MOT_MB = 1024 * 1024;

let admin: string, manager: string, cashier: string, barista: string;

beforeAll(async () => {
  [admin, manager, cashier, barista] = await Promise.all(["chuquan", "quanly", "thungan1", "phache1"].map(tokenOf));
});
afterAll(async () => { await db.end(); });

const upload = (id: number, buf: Buffer, filename: string, contentType: string, token: string | null = admin) => {
  const r = api().post(`/api/products/${id}/image`);
  if (token) r.set("Authorization", `Bearer ${token}`);
  return r.attach("file", buf, { filename, contentType });
};
const imageRows = async (id = BAC_XIU) =>
  (await db.query("SELECT mime, octet_length(data)::int AS size FROM product_images WHERE product_id = $1", [id])).rows;

describe("Quyền tải ảnh (chỉ chủ quán)", () => {
  it("chưa đăng nhập → 401, không lưu gì", async () => {
    expect((await upload(BAC_XIU, PNG, "a.png", "image/png", null)).status).toBe(401);
    expect(await imageRows()).toEqual([]);
  });
  it.each([["thu ngân", () => cashier], ["quản lý", () => manager], ["pha chế", () => barista]])("%s → 403", async (_, tok) => {
    expect((await upload(BAC_XIU, PNG, "a.png", "image/png", tok())).status).toBe(403);
    expect(await imageRows()).toEqual([]);
  });
});

describe("Kiểm tra file", () => {
  it("file chữ đặt tên .png, khai image/png → 422 (máy chủ xem nội dung thật)", async () => {
    const r = await upload(BAC_XIU, Buffer.from("day khong phai anh"), "gia.png", "image/png");
    expect(r.status).toBe(422);
    expect(await imageRows()).toEqual([]);
  });
  it("thiếu file → 422", async () => {
    const r = await api().post(`/api/products/${BAC_XIU}/image`).set("Authorization", `Bearer ${admin}`).field("x", "1");
    expect(r.status).toBe(422);
  });
  it("biên: 1MB + 1 byte → 422", async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(MOT_MB + 1 - PNG.length)]);
    expect((await upload(BAC_XIU, big, "to.png", "image/png")).status).toBe(422);
    expect(await imageRows()).toEqual([]);
  });
  it("món không tồn tại → 404", async () => {
    expect((await upload(KHONG_CO, PNG, "a.png", "image/png")).status).toBe(404);
  });
});

describe("Tải lên, xem, thay, xóa", () => {
  it("biên: đúng 1MB được nhận; loại ảnh lấy theo nội dung, không theo tên/Content-Type", async () => {
    const exact = Buffer.concat([JPG, Buffer.alloc(MOT_MB - JPG.length)]);
    const r = await upload(BAC_XIU, exact, "anh.png", "image/png");
    expect(r.status).toBe(200);
    expect(await imageRows()).toEqual([{ mime: "image/jpeg", size: MOT_MB }]);
  });

  it("PNG → 200; mọi vai đã đăng nhập xem được đúng byte; chưa đăng nhập → 401", async () => {
    const r = await upload(BAC_XIU, PNG, "bac-xiu.png", "image/png");
    expect(r.status).toBe(200);
    expect(r.body.version).toEqual(expect.any(Number));

    const g = await api().get(`/api/products/${BAC_XIU}/image`).set("Authorization", `Bearer ${barista}`).buffer(true);
    expect(g.status).toBe(200);
    expect(g.headers["content-type"]).toBe("image/png");
    expect(Buffer.compare(g.body as Buffer, PNG)).toBe(0);
    expect((await api().get(`/api/products/${BAC_XIU}/image`)).status).toBe(401);
  });

  it("WebP thay ảnh cũ (vẫn 1 dòng)", async () => {
    expect((await upload(BAC_XIU, WEBP, "x.webp", "image/webp")).status).toBe(200);
    expect(await imageRows()).toEqual([{ mime: "image/webp", size: WEBP.length }]);
  });

  it("thu ngân xóa → 403; chủ quán xóa → 200, xem lại → 404", async () => {
    expect((await api().delete(`/api/products/${BAC_XIU}/image`).set("Authorization", `Bearer ${cashier}`)).status).toBe(403);
    expect((await api().delete(`/api/products/${BAC_XIU}/image`).set("Authorization", `Bearer ${admin}`)).status).toBe(200);
    expect(await imageRows()).toEqual([]);
    expect((await api().get(`/api/products/${BAC_XIU}/image`).set("Authorization", `Bearer ${admin}`)).status).toBe(404);
  });
});
