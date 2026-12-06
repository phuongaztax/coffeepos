/**
 * REQ-011 — thanh toán chuyển khoản VietQR + webhook SePay.
 * Kỹ thuật: chuyển trạng thái (unpaid → paid / expired), phân vùng webhook (sai khóa, trùng, sai tiền, mã lạ, tiền ra),
 * biên thời gian hết hạn (10 phút).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { api, db, tokenOf } from "../support/api";
import { TEST_PAYMENT_ENV } from "../support/test-db";

const BAC_XIU = 1; // 35.000đ
let cashier: string, manager: string, barista: string;
let sepayId = 900000;

beforeAll(async () => {
  [cashier, manager, barista] = await Promise.all([tokenOf("thungan1"), tokenOf("quanly"), tokenOf("phache1")]);
});
afterAll(async () => { await db.end(); });

async function donChuyenKhoan(qty = 1) {
  const r = await api().post("/api/orders").set("Authorization", `Bearer ${cashier}`)
    .send({ source: "counter_1", paymentMethod: "transfer", items: [{ productId: BAC_XIU, size: "M", qty }] });
  expect(r.status).toBe(201);
  return r.body as { id: string; code: string; total: number };
}

const ref = (code: string) => code.replaceAll("-", "");
const giaoDich = (over: Record<string, unknown> = {}) => ({
  id: ++sepayId, gateway: "TestBank", transactionDate: "2026-12-06 08:00:00",
  accountNumber: TEST_PAYMENT_ENV.BANK_ACCOUNT_NO, code: null, content: "", transferType: "in",
  transferAmount: 35000, accumulated: 0, subAccount: null, referenceCode: "FT001", description: "", ...over,
});
const webhook = (body: object, key: string | null = TEST_PAYMENT_ENV.SEPAY_WEBHOOK_KEY) => {
  const r = api().post("/api/sepay/webhook");
  if (key !== null) r.set("Authorization", `Apikey ${key}`);
  return r.send(body);
};
const trangThai = async (id: string) =>
  (await db.query("SELECT status, payment_status, paid_at, paid_by FROM orders WHERE id = $1", [id])).rows[0];
const giaoDichDaLuu = async (sid: number) =>
  (await db.query("SELECT status, order_id, reason FROM bank_transactions WHERE sepay_id = $1", [sid])).rows;
const payment = (id: string, token = cashier) => api().get(`/api/orders/${id}/payment`).set("Authorization", `Bearer ${token}`);

describe("Tạo đơn chuyển khoản", () => {
  it("đơn chuyển khoản chờ tiền: payment_status = unpaid, có mã thanh toán và chuỗi VietQR đúng số tiền server tính", async () => {
    const o = await donChuyenKhoan(2);
    expect(await trangThai(o.id)).toMatchObject({ status: "pending", payment_status: "unpaid", paid_at: null });
    const r = await payment(o.id);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ code: o.code, total: 70000, paymentStatus: "unpaid", paymentRef: ref(o.code) });
    expect(r.body.qr).toContain("540570000");
    expect(r.body.qr).toContain(ref(o.code));
    const conLai = new Date(r.body.expiresAt).getTime() - Date.now();
    expect(conLai).toBeGreaterThan(9 * 60_000);
    expect(conLai).toBeLessThanOrEqual(10 * 60_000);
  });

  it("đơn tiền mặt, đơn app: coi như đã thanh toán", async () => {
    const r = await api().post("/api/orders").set("Authorization", `Bearer ${cashier}`)
      .send({ source: "counter_1", paymentMethod: "cash", items: [{ productId: BAC_XIU, size: "M", qty: 1 }] });
    expect((await trangThai(r.body.id)).payment_status).toBe("paid");
  });

  it("pha chế không 'Nhận' được đơn chưa trả tiền → 409", async () => {
    const o = await donChuyenKhoan();
    const r = await api().patch(`/api/orders/${o.id}/status`).set("Authorization", `Bearer ${barista}`).send({ status: "preparing" });
    expect(r.status).toBe(409);
    expect((await trangThai(o.id)).status).toBe("pending");
  });

  it("thu ngân hủy được đơn đang chờ chuyển khoản", async () => {
    const o = await donChuyenKhoan();
    const r = await api().patch(`/api/orders/${o.id}/status`).set("Authorization", `Bearer ${cashier}`).send({ status: "cancelled" });
    expect(r.status).toBe(200);
  });
});

describe("Webhook SePay", () => {
  it("thiếu hoặc sai API Key → 401, không lưu gì", async () => {
    const o = await donChuyenKhoan();
    const g1 = giaoDich({ content: ref(o.code) });
    expect((await webhook(g1, null)).status).toBe(401);
    const g2 = giaoDich({ content: ref(o.code) });
    expect((await webhook(g2, "sai-khoa")).status).toBe(401);
    expect(await giaoDichDaLuu(g1.id)).toHaveLength(0);
    expect(await giaoDichDaLuu(g2.id)).toHaveLength(0);
    expect((await trangThai(o.id)).payment_status).toBe("unpaid");
  });

  it("đúng mã + đúng số tiền → 200 {success:true}, đơn đã thanh toán, pha chế nhận được", async () => {
    const o = await donChuyenKhoan();
    const g = giaoDich({ content: `MBVCB.123.${ref(o.code)}.chuyen tien` });
    const r = await webhook(g);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ success: true });
    const s = await trangThai(o.id);
    expect(s).toMatchObject({ status: "pending", payment_status: "paid", paid_by: null });
    expect(s.paid_at).not.toBeNull();
    expect(await giaoDichDaLuu(g.id)).toEqual([{ status: "matched", order_id: o.id, reason: null }]);
    expect((await payment(o.id)).body.paymentStatus).toBe("paid");
    const nhan = await api().patch(`/api/orders/${o.id}/status`).set("Authorization", `Bearer ${barista}`).send({ status: "preparing" });
    expect(nhan.status).toBe(200);
  });

  it("SePay gửi lại cùng giao dịch (trùng id) → 200, chỉ lưu một lần", async () => {
    const o = await donChuyenKhoan();
    const g = giaoDich({ content: ref(o.code) });
    expect((await webhook(g)).status).toBe(200);
    expect((await webhook(g)).status).toBe(200);
    expect(await giaoDichDaLuu(g.id)).toHaveLength(1);
  });

  it("chuyển thiếu → không tự xác nhận, vào đối soát; đơn không tự hết hạn khi đang chờ duyệt", async () => {
    const o = await donChuyenKhoan();
    const g = giaoDich({ content: ref(o.code), transferAmount: 34000 });
    expect((await webhook(g)).status).toBe(200);
    expect((await trangThai(o.id)).payment_status).toBe("unpaid");
    expect(await giaoDichDaLuu(g.id)).toEqual([{ status: "review", order_id: o.id, reason: expect.stringMatching(/thiếu 1\.000đ/) }]);

    await db.query("UPDATE orders SET created_at = now() - interval '11 minutes' WHERE id = $1", [o.id]);
    const p = await payment(o.id);
    expect(p.body.paymentStatus).toBe("unpaid");
    expect(p.body.warning).toMatch(/thiếu/);
  });

  it("chuyển thừa → vào đối soát", async () => {
    const o = await donChuyenKhoan();
    const g = giaoDich({ content: ref(o.code), transferAmount: 50000 });
    await webhook(g);
    expect((await giaoDichDaLuu(g.id))[0]).toMatchObject({ status: "review", reason: expect.stringMatching(/thừa 15\.000đ/) });
  });

  it("nội dung không có mã đơn → lưu, vào đối soát", async () => {
    const g = giaoDich({ content: "chuyen tien ca phe" });
    expect((await webhook(g)).status).toBe(200);
    expect(await giaoDichDaLuu(g.id)).toEqual([{ status: "review", order_id: null, reason: expect.stringMatching(/không khớp/i) }]);
  });

  it("tiền ra hoặc tài khoản khác → lưu, bỏ qua", async () => {
    const o = await donChuyenKhoan();
    const g1 = giaoDich({ content: ref(o.code), transferType: "out" });
    const g2 = giaoDich({ content: ref(o.code), accountNumber: "123456789" });
    await webhook(g1); await webhook(g2);
    expect((await giaoDichDaLuu(g1.id))[0].status).toBe("ignored");
    expect((await giaoDichDaLuu(g2.id))[0].status).toBe("ignored");
    expect((await trangThai(o.id)).payment_status).toBe("unpaid");
  });

  it("body sai định dạng → 422", async () => {
    expect((await webhook({ hello: 1 })).status).toBe(422);
  });
});

describe("Hết hạn 10 phút", () => {
  it("9 phút chưa hết hạn; quá 10 phút → tự hủy, tiền về muộn vào đối soát", async () => {
    const o = await donChuyenKhoan();
    await db.query("UPDATE orders SET created_at = now() - interval '9 minutes' WHERE id = $1", [o.id]);
    expect((await payment(o.id)).body.paymentStatus).toBe("unpaid");

    await db.query("UPDATE orders SET created_at = now() - interval '10 minutes 1 second' WHERE id = $1", [o.id]);
    expect((await payment(o.id)).body).toMatchObject({ status: "cancelled", paymentStatus: "expired" });

    const g = giaoDich({ content: ref(o.code) });
    await webhook(g);
    expect((await giaoDichDaLuu(g.id))[0]).toMatchObject({ status: "review", order_id: o.id });
    expect((await trangThai(o.id)).payment_status).toBe("expired");
  });
});

describe("Quản lý xác nhận tay, đối soát", () => {
  it("thu ngân không được xác nhận tay → 403; quản lý xác nhận → paid, lưu người xác nhận", async () => {
    const o = await donChuyenKhoan();
    const post = (token: string) => api().post(`/api/orders/${o.id}/payment`).set("Authorization", `Bearer ${token}`).send({ action: "confirm" });
    expect((await post(cashier)).status).toBe(403);
    expect((await post(manager)).status).toBe(200);
    const s = await trangThai(o.id);
    expect(s.payment_status).toBe("paid");
    expect(s.paid_by).not.toBeNull();
    expect((await post(manager)).status).toBe(409); // đã thanh toán rồi
  });

  it("quản lý duyệt giao dịch chuyển thiếu cho đơn → đơn paid, giao dịch resolved", async () => {
    const o = await donChuyenKhoan();
    const g = giaoDich({ content: ref(o.code), transferAmount: 30000 });
    await webhook(g);
    const { rows } = await db.query("SELECT id FROM bank_transactions WHERE sepay_id = $1", [g.id]);
    const post = (body: object, token = manager) => api().post(`/api/bank-transactions/${rows[0].id}`).set("Authorization", `Bearer ${token}`).send(body);

    expect((await post({ action: "confirm-order" }, cashier)).status).toBe(403);
    expect((await post({ action: "confirm-order" })).status).toBe(200);
    expect((await trangThai(o.id)).payment_status).toBe("paid");
    expect((await giaoDichDaLuu(g.id))[0].status).toBe("resolved");
    expect((await post({ action: "confirm-order" })).status).toBe(409);
  });

  it("giao dịch không khớp đơn → quản lý đánh dấu đã xử lý kèm ghi chú", async () => {
    const g = giaoDich({ content: "khach chuyen nham" });
    await webhook(g);
    const { rows } = await db.query("SELECT id FROM bank_transactions WHERE sepay_id = $1", [g.id]);
    const r = await api().post(`/api/bank-transactions/${rows[0].id}`).set("Authorization", `Bearer ${manager}`)
      .send({ action: "resolve", note: "Đã hoàn tiền cho khách" });
    expect(r.status).toBe(200);
    const t = await db.query("SELECT status, note, resolved_by FROM bank_transactions WHERE id = $1", [rows[0].id]);
    expect(t.rows[0]).toMatchObject({ status: "resolved", note: "Đã hoàn tiền cho khách" });
    expect(t.rows[0].resolved_by).not.toBeNull();
  });
});

describe("Báo cáo", () => {
  it("doanh thu tháng không tính đơn chuyển khoản chưa trả tiền", async () => {
    const thang = (await db.query("SELECT to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') AS m")).rows[0].m;
    const truoc = (await db.query(
      `SELECT COALESCE(sum(total), 0)::int AS s FROM orders
       WHERE status <> 'cancelled' AND payment_status = 'paid'
         AND to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') = $1`, [thang])).rows[0].s;
    await donChuyenKhoan(3);
    const r = await api().get(`/api/reports?month=${thang}`).set("Authorization", `Bearer ${manager}`);
    expect(r.status).toBe(200);
    expect(r.body.kpi.revenue).toBe(truoc);
  });
});
