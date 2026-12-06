import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { api, counts, db, markPaid, tokenOf } from "../support/api";

const BAC_XIU = 1;      // 35.000đ trong seed test
const TRA_VAI = 5;      // 42.000đ
const SINH_TO_BO = 7;   // đã ngừng bán

let cashier: string, manager: string, barista: string;

beforeAll(async () => {
  [cashier, manager, barista] = await Promise.all([tokenOf("thungan1"), tokenOf("quanly"), tokenOf("phache1")]);
});
afterAll(async () => { await db.end(); });

const createOrder = (body: object, token = cashier) =>
  api().post("/api/orders").set("Authorization", `Bearer ${token}`).send(body);

describe("2. Đặt 2 ly bạc xỉu", () => {
  it("trả mã đơn; DB lưu số lượng 2, đơn giá 35.000đ, tổng 70.000đ", async () => {
    const r = await createOrder({ source: "counter_1", paymentMethod: "transfer", items: [{ productId: BAC_XIU, size: "M", qty: 2 }] });
    expect(r.status).toBe(201);
    expect(r.body.code).toMatch(/^CP-\d{6}-\d{4}$/);
    expect(r.body.total).toBe(70000);

    const o = await db.query("SELECT id, code, total, status FROM orders WHERE code = $1", [r.body.code]);
    expect(o.rows).toHaveLength(1);
    expect(o.rows[0]).toMatchObject({ total: 70000, status: "pending" });
    const it = await db.query("SELECT product_id, size, qty, unit_price, line_total FROM order_items WHERE order_id = $1", [o.rows[0].id]);
    expect(it.rows).toEqual([{ product_id: BAC_XIU, size: "M", qty: 2, unit_price: 35000, line_total: 70000 }]);
  });

  it("đơn tiền mặt gắn với két đang mở của Quầy 1", async () => {
    const r = await createOrder({ source: "counter_1", paymentMethod: "cash", items: [{ productId: BAC_XIU, size: "M", qty: 2 }] });
    expect(r.status).toBe(201);
    const o = await db.query("SELECT cash_session_id FROM orders WHERE code = $1", [r.body.code]);
    expect(o.rows[0].cash_session_id).not.toBeNull();
  });
});

describe("3. Không tin giá/tổng tiền client gửi", () => {
  it("bỏ qua price, unitPrice, total do client tự nhập — dùng giá trong DB", async () => {
    const r = await createOrder({
      source: "counter_1", paymentMethod: "transfer", total: 1000,
      items: [{ productId: BAC_XIU, size: "M", qty: 2, price: 1000, unitPrice: 1000 }],
    });
    expect(r.status).toBe(201);
    expect(r.body.total).toBe(70000);
    const o = await db.query(
      "SELECT o.total, i.unit_price FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.code = $1", [r.body.code]);
    expect(o.rows).toEqual([{ total: 70000, unit_price: 35000 }]);
  });

  it("size L cộng 6.000đ theo giá DB, không theo client", async () => {
    const r = await createOrder({ source: "counter_1", paymentMethod: "transfer", items: [{ productId: BAC_XIU, size: "L", qty: 1, price: 1 }] });
    expect(r.status).toBe(201);
    expect(r.body.total).toBe(41000);
  });
});

describe("4. Từ chối dữ liệu sai và không ghi gì vào DB", () => {
  const cases: [string, object][] = [
    ["số lượng 0", { productId: BAC_XIU, size: "M", qty: 0 }],
    ["số lượng 51 (vượt 50)", { productId: BAC_XIU, size: "M", qty: 51 }],
    ["mã món không tồn tại", { productId: 99999, size: "M", qty: 1 }],
    ["món đã ngừng bán", { productId: SINH_TO_BO, size: "M", qty: 1 }],
  ];
  it.each(cases)("%s → 422, không phát sinh đơn/chi tiết đơn", async (_, item) => {
    const before = await counts();
    const r = await createOrder({ source: "counter_1", paymentMethod: "transfer", items: [item] });
    expect(r.status).toBe(422);
    expect(r.body.error).toBeTruthy();
    expect(await counts()).toEqual(before);
  });

  it("đơn có 1 món hợp lệ + 1 món ngừng bán → 422, không lưu phần hợp lệ", async () => {
    const before = await counts();
    const r = await createOrder({ source: "counter_1", paymentMethod: "transfer",
      items: [{ productId: BAC_XIU, size: "M", qty: 1 }, { productId: SINH_TO_BO, size: "M", qty: 1 }] });
    expect(r.status).toBe(422);
    expect(await counts()).toEqual(before);
  });

  it("đơn rỗng → 422", async () => {
    const before = await counts();
    const r = await createOrder({ source: "counter_1", paymentMethod: "transfer", items: [] });
    expect(r.status).toBe(422);
    expect(await counts()).toEqual(before);
  });
});

describe("5. Phân quyền API quản trị đơn", () => {
  let id: string, code: string;
  beforeAll(async () => {
    const r = await createOrder({ source: "counter_2", paymentMethod: "transfer", items: [{ productId: TRA_VAI, size: "M", qty: 1 }] });
    ({ id, code } = r.body);
    await markPaid(id);
  });

  it("chưa đăng nhập: xem danh sách, xem đơn, đổi trạng thái, tạo đơn đều 401", async () => {
    expect((await api().get("/api/orders")).status).toBe(401);
    expect((await api().get(`/api/orders/${id}`)).status).toBe(401);
    expect((await api().patch(`/api/orders/${id}/status`).send({ status: "preparing" })).status).toBe(401);
    expect((await api().post("/api/orders").send({ source: "counter_1", paymentMethod: "transfer", items: [{ productId: 1, size: "M", qty: 1 }] })).status).toBe(401);
  });

  it("token giả/hết hạn → 401", async () => {
    const r = await api().get("/api/orders").set("Authorization", "Bearer abc.def.ghi");
    expect(r.status).toBe(401);
  });

  it("sai mật khẩu → 401", async () => {
    expect((await api().post("/api/login").send({ username: "quanly", password: "sai" })).status).toBe(401);
  });

  it("pha chế không được tạo đơn → 403", async () => {
    const r = await createOrder({ source: "counter_1", paymentMethod: "transfer", items: [{ productId: 1, size: "M", qty: 1 }] }, barista);
    expect(r.status).toBe(403);
  });

  it("quản lý đăng nhập: tìm đơn theo mã, xem chi tiết, cập nhật trạng thái", async () => {
    const list = await api().get(`/api/orders?q=${code}`).set("Authorization", `Bearer ${manager}`);
    expect(list.status).toBe(200);
    expect(list.body.rows.map((o: { code: string }) => o.code)).toEqual([code]);

    const detail = await api().get(`/api/orders/${code}`).set("Authorization", `Bearer ${manager}`);
    expect(detail.status).toBe(200);
    expect(detail.body).toMatchObject({ code, total: 42000, status: "pending" });

    const upd = await api().patch(`/api/orders/${id}/status`).set("Authorization", `Bearer ${manager}`).send({ status: "preparing" });
    expect(upd.status).toBe(200);
    expect((await db.query("SELECT status FROM orders WHERE id = $1", [id])).rows[0].status).toBe("preparing");
  });

  it("đơn không tồn tại → 404", async () => {
    expect((await api().get("/api/orders/99999999").set("Authorization", `Bearer ${manager}`)).status).toBe(404);
  });
});

describe("6. Chuyển trạng thái đơn (luồng thật: pending → preparing → done)", () => {
  let id: string;
  const status = async () => (await db.query("SELECT status, done_at FROM orders WHERE id = $1", [id])).rows[0];
  const patch = (s: unknown, token = barista) => api().patch(`/api/orders/${id}/status`).set("Authorization", `Bearer ${token}`).send({ status: s });

  beforeAll(async () => {
    id = (await createOrder({ source: "counter_1", paymentMethod: "transfer", items: [{ productId: BAC_XIU, size: "M", qty: 1 }] })).body.id;
    await markPaid(id);
  });

  it("pending → done (bỏ bước) bị từ chối 409, trạng thái giữ nguyên", async () => {
    const r = await patch("done");
    expect(r.status).toBe(409);
    expect(await status()).toMatchObject({ status: "pending", done_at: null });
  });

  it("trạng thái CONFIRMED không có trong hệ thống → 422, giữ nguyên", async () => {
    expect((await patch("CONFIRMED")).status).toBe(422);
    expect((await status()).status).toBe("pending");
  });

  it("thu ngân không được bấm Nhận pha → 403, giữ nguyên", async () => {
    expect((await patch("preparing", cashier)).status).toBe(403);
    expect((await status()).status).toBe("pending");
  });

  it("pending → preparing → done thành công, có thời điểm hoàn tất", async () => {
    expect((await patch("preparing")).status).toBe(200);
    expect((await status()).status).toBe("preparing");
    expect((await patch("done")).status).toBe(200);
    const s = await status();
    expect(s.status).toBe("done");
    expect(s.done_at).not.toBeNull();
  });

  it("done → cancelled bị từ chối 409", async () => {
    expect((await patch("cancelled", cashier)).status).toBe(409);
    expect((await status()).status).toBe("done");
  });
});

describe("Mã đơn không trùng khi bán đồng thời", () => {
  it("20 đơn gửi cùng lúc → 20 mã khác nhau", async () => {
    const rs = await Promise.all(Array.from({ length: 20 }, () =>
      createOrder({ source: "grabfood", paymentMethod: "app", items: [{ productId: BAC_XIU, size: "M", qty: 1 }] })));
    expect(rs.every((r) => r.status === 201)).toBe(true);
    expect(new Set(rs.map((r) => r.body.code)).size).toBe(20);
  });
});
