import "server-only";
import { query, queryOne } from "../db";
import { AppError } from "../errors";

export const STATIONS: Record<string, string> = {
  counter_1: "Quầy 1",
  counter_2: "Quầy 2",
  bar: "Quầy pha",
  manager: "Quản lý",
};

export const CA_MAU = [
  { name: "Ca sáng", start: "07:00", end: "12:00" },
  { name: "Ca chiều", start: "12:00", end: "17:00" },
  { name: "Ca tối", start: "17:00", end: "22:00" },
];

export type ShiftRow = {
  id: number; user_id: number; full_name: string; role: string; work_date: string;
  name: string; station: string; start_time: string; end_time: string;
};

export async function listShifts(from: string, to: string) {
  return query<ShiftRow>(
    `SELECT s.id, s.user_id, u.full_name, u.role, to_char(s.work_date, 'YYYY-MM-DD') AS work_date, s.name, s.station,
            to_char(s.start_time, 'HH24:MI') AS start_time, to_char(s.end_time, 'HH24:MI') AS end_time
     FROM shifts s JOIN users u ON u.id = s.user_id
     WHERE s.work_date BETWEEN $1::date AND $2::date
     ORDER BY s.work_date, s.start_time, s.station, u.full_name`,
    [from, to],
  );
}

/** Xếp ca (QP-2): chồng giờ → 409 nhờ ràng buộc EXCLUDE trong CSDL. Ca nửa mở [bắt đầu, kết thúc). */
export async function createShift(input: { userId: unknown; date: unknown; name: unknown; station: unknown; start: unknown; end: unknown }) {
  const userId = Number(input.userId);
  const date = String(input.date ?? "");
  const start = String(input.start ?? "");
  const end = String(input.end ?? "");
  const station = String(input.station ?? "");
  const name = String(input.name ?? "").trim() || "Ca";
  if (!Number.isInteger(userId) || userId <= 0) throw new AppError(422, "Chọn nhân viên");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new AppError(422, "Ngày không hợp lệ");
  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) throw new AppError(422, "Giờ không hợp lệ");
  if (end <= start) throw new AppError(422, "Giờ kết thúc phải sau giờ bắt đầu");
  if (!(station in STATIONS)) throw new AppError(422, "Vị trí không hợp lệ");
  try {
    return await queryOne<{ id: number }>(
      `INSERT INTO shifts (user_id, work_date, name, station, start_time, end_time)
       VALUES ($1, $2::date, $3, $4, $5::time, $6::time) RETURNING id`,
      [userId, date, name, station, start, end],
    );
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "23P01") throw new AppError(409, "Nhân viên này đã có ca chồng giờ trong ngày");
    if (code === "23503") throw new AppError(422, "Nhân viên không tồn tại");
    throw e;
  }
}

export async function deleteShift(id: number) {
  const r = await queryOne<{ id: number }>(
    "DELETE FROM shifts s WHERE s.id = $1 AND NOT EXISTS (SELECT 1 FROM attendance a WHERE a.shift_id = s.id) RETURNING id",
    [id],
  );
  if (!r) throw new AppError(409, "Không xóa được: ca không tồn tại hoặc đã có chấm công");
}

export async function listStaff() {
  return query<{ id: number; full_name: string; role: string }>(
    "SELECT id, full_name, role FROM users WHERE active AND role <> 'admin' ORDER BY id",
  );
}
