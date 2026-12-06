/**
 * REQ-011 — hàm thuần thanh toán chuyển khoản (không cần server).
 * Kỹ thuật: phân vùng (nội dung CK có/không mã, viết thường, có dấu cách), biên số tiền (thiếu 1đ / đủ / thừa 1đ),
 * bảng quyết định cho xetGiaoDich.
 */
import { describe, expect, it } from "vitest";
import { binChoQr, crc16, maThanhToan, timMaThanhToan, vietQrPayload, xetGiaoDich } from "../../src/lib/domain/thanh-toan";

describe("mã thanh toán trong nội dung chuyển khoản", () => {
  it("CP-261206-0042 → CP2612060042 (bỏ dấu gạch vì ngân hàng hay xóa ký tự đặc biệt)", () => {
    expect(maThanhToan("CP-261206-0042")).toBe("CP2612060042");
  });

  it.each([
    ["CP2612060042", "CP2612060042"],
    ["MBVCB.1234.CP2612060042.CT tu 0123", "CP2612060042"],
    ["chuyen tien cp 261206 0042", "CP2612060042"],
    ["CP-261206-0042 FT2634012345", "CP2612060042"],
    ["Thanh toan don CP261206004299999", "CP2612060042"],
  ])("tìm được mã trong %j", (content, ma) => {
    expect(timMaThanhToan(content)).toBe(ma);
  });

  it.each([[""], ["chuyen tien ca phe"], ["CP12345"], [null]])("không có mã → null (%j)", (content) => {
    expect(timMaThanhToan(content)).toBeNull();
  });

  it("ưu tiên trường code SePay đã nhận diện, nếu có", () => {
    expect(timMaThanhToan("noi dung khac", "CP2612060042")).toBe("CP2612060042");
  });
});

describe("chuỗi VietQR (EMVCo)", () => {
  it("CRC-16/CCITT-FALSE: '123456789' → 29B1", () => {
    expect(crc16("123456789")).toBe("29B1");
  });

  it("có BIN, số tài khoản, số tiền, nội dung, mã nước; CRC đúng ở cuối", () => {
    const p = vietQrPayload({ bin: "970436", accountNo: "0000000001", amount: 35000, info: "CP2612060042" });
    expect(p.startsWith("000201010212")).toBe(true);                   // phiên bản 01, QR động (có số tiền)
    expect(p).toContain("0010A000000727");                              // NAPAS
    expect(p).toContain("0006970436" + "01100000000001");               // BIN + số tài khoản
    expect(p).toContain("0208QRIBFTTA");                                // chuyển tới tài khoản
    expect(p).toContain("5303704");                                     // VND
    expect(p).toContain("540535000");                                   // 35.000đ
    expect(p).toContain("5802VN");
    expect(p).toContain("62160812CP2612060042");                        // nội dung CK
    expect(p.slice(-8, -4)).toBe("6304");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
});

describe("xét giao dịch SePay (bảng quyết định)", () => {
  const TK = "0000000001";
  const vao = (amount: number, extra: object = {}) => ({ transferType: "in", amount, accountNumber: TK, subAccount: null, ...extra });
  const donCho = { total: 35000, status: "pending", payment_status: "unpaid" };

  it("đúng tài khoản, đúng số tiền, đơn đang chờ → matched", () => {
    expect(xetGiaoDich(vao(35000), TK, donCho)).toEqual({ loai: "matched" });
  });
  it("tiền ra → ignored", () => {
    expect(xetGiaoDich(vao(35000, { transferType: "out" }), TK, donCho).loai).toBe("ignored");
  });
  it("tài khoản khác → ignored", () => {
    expect(xetGiaoDich(vao(35000, { accountNumber: "999" }), TK, donCho).loai).toBe("ignored");
  });
  it("tài khoản ảo (subAccount) trùng tài khoản quán → vẫn nhận", () => {
    expect(xetGiaoDich(vao(35000, { accountNumber: "999", subAccount: TK }), TK, donCho).loai).toBe("matched");
  });
  it("không khớp đơn nào → review", () => {
    expect(xetGiaoDich(vao(35000), TK, null)).toMatchObject({ loai: "review", lyDo: expect.stringMatching(/không khớp/i) });
  });
  it("thiếu 1đ → review, ghi rõ số thiếu", () => {
    expect(xetGiaoDich(vao(34999), TK, donCho)).toMatchObject({ loai: "review", lyDo: expect.stringMatching(/thiếu 1đ/i) });
  });
  it("thừa 1đ → review, ghi rõ số thừa", () => {
    expect(xetGiaoDich(vao(35001), TK, donCho)).toMatchObject({ loai: "review", lyDo: expect.stringMatching(/thừa 1đ/i) });
  });
  it("đơn đã hủy / hết hạn → review", () => {
    expect(xetGiaoDich(vao(35000), TK, { ...donCho, status: "cancelled", payment_status: "expired" }).loai).toBe("review");
  });
  it("đơn đã thanh toán rồi (chuyển hai lần) → review", () => {
    expect(xetGiaoDich(vao(35000), TK, { ...donCho, payment_status: "paid" }).loai).toBe("review");
  });
});

describe("chế độ trải nghiệm (chưa gắn ngân hàng thật)", () => {
  it("có BIN thật → dùng BIN đó", () => {
    expect(binChoQr("970436", false)).toBe("970436");
    expect(binChoQr("970436", true)).toBe("970436");
  });
  it("chưa có BIN, đang trải nghiệm → BIN 000000 (không ngân hàng nào nhận, không thể chuyển nhầm tiền thật)", () => {
    expect(binChoQr(null, true)).toBe("000000");
  });
  it("chưa có BIN, không trải nghiệm → không vẽ QR", () => {
    expect(binChoQr(null, false)).toBeNull();
  });
});
