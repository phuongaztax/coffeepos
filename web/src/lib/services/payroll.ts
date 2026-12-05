import "server-only";
import { query, tx } from "../db";
import { AppError } from "../errors";
import { kyLuongHopLe, tinhLuong } from "../domain/luong";

export type PayrollRow = {
  user_id: number; full_name: string; role: string; hourly_wage: number;
  regular_minutes: number; overtime_minutes: number; gross_pay: number; missing_checkout: number; created_at: Date;
};

export async function listPayroll(period: string) {
  return query<PayrollRow>(
    `SELECT p.user_id, u.full_name, u.role, p.hourly_wage, p.regular_minutes, p.overtime_minutes, p.gross_pay,
            p.missing_checkout, p.created_at
     FROM payroll p JOIN users u ON u.id = p.user_id WHERE p.period = $1 ORDER BY u.id`,
    [period],
  );
}

export async function listPeriods() {
  const rows = await query<{ period: string }>(
    `SELECT DISTINCT to_char(check_in AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') AS period FROM attendance
     UNION SELECT DISTINCT period FROM payroll ORDER BY 1 DESC`,
  );
  return rows.map((r) => r.period);
}

/** Tạo bảng lương (DC-3): bắt buộc kỳ; tính từ chấm công thật bằng tinhLuong(); tạo lại thì ghi đè. */
export async function generatePayroll(period: unknown) {
  if (!kyLuongHopLe(period)) throw new AppError(422, "Thiếu hoặc sai kỳ lương (YYYY-MM)");
  const staff = await query<{ id: number; hourly_wage: number }>(
    "SELECT id, hourly_wage FROM users WHERE role <> 'admin' AND active",
  );
  const att = await query<{ user_id: number; check_in: Date; check_out: Date | null }>(
    `SELECT user_id, check_in, check_out FROM attendance
     WHERE to_char(check_in AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') = $1`,
    [period],
  );
  return tx(async (c) => {
    await c.query("DELETE FROM payroll WHERE period = $1", [period]);
    let n = 0;
    for (const s of staff) {
      const lan = att.filter((a) => a.user_id === s.id).map((a) => ({ checkIn: a.check_in, checkOut: a.check_out }));
      if (!lan.length) continue;
      const kq = tinhLuong(lan, s.hourly_wage);
      await c.query(
        `INSERT INTO payroll (period, user_id, regular_minutes, overtime_minutes, hourly_wage, gross_pay, missing_checkout)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [period, s.id, kq.phutThuong, kq.phutTangCa, s.hourly_wage, kq.luong, kq.quenRaCa],
      );
      n++;
    }
    return n;
  });
}
