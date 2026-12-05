import "server-only";
import { query, queryOne, tx } from "../db";
import { AppError } from "../errors";

/** Một lần chấm công chưa ra ca trong 16 giờ gần nhất = "đang trong ca". Cũ hơn coi là quên ra ca. */
const OPEN_WINDOW = "16 hours";

export type AttendanceRow = {
  id: number; user_id: number; full_name: string; role: string;
  check_in: Date; check_out: Date | null; minutes: number | null; forgot: boolean;
};

export async function currentAttendance(userId: number) {
  return queryOne<{ id: number; check_in: Date }>(
    `SELECT id, check_in FROM attendance
     WHERE user_id = $1 AND check_out IS NULL AND check_in > now() - interval '${OPEN_WINDOW}'
     ORDER BY check_in DESC LIMIT 1`,
    [userId],
  );
}

/** Vào ca (QP-2): đang trong ca → 409. Khóa theo user để hai lần bấm cùng lúc không tạo hai dòng. */
export async function checkIn(userId: number) {
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(42, $1)", [userId]);
    const open = await c.query(
      `SELECT 1 FROM attendance WHERE user_id = $1 AND check_out IS NULL AND check_in > now() - interval '${OPEN_WINDOW}'`,
      [userId],
    );
    if (open.rowCount) throw new AppError(409, "Bạn đang trong ca, không vào ca lần nữa");
    const shift = await c.query<{ id: number }>(
      `SELECT id FROM shifts WHERE user_id = $1 AND work_date = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
       ORDER BY abs(extract(epoch FROM (work_date + start_time) - (now() AT TIME ZONE 'Asia/Ho_Chi_Minh'))) LIMIT 1`,
      [userId],
    );
    const r = await c.query<{ id: number; check_in: Date }>(
      "INSERT INTO attendance (user_id, shift_id, check_in) VALUES ($1, $2, now()) RETURNING id, check_in",
      [userId, shift.rows[0]?.id ?? null],
    );
    return r.rows[0];
  });
}

/** Ra ca: chưa vào ca → 422. */
export async function checkOut(userId: number) {
  const r = await queryOne<{ id: number; check_in: Date; check_out: Date }>(
    `UPDATE attendance SET check_out = now()
     WHERE id = (SELECT id FROM attendance WHERE user_id = $1 AND check_out IS NULL
                 AND check_in > now() - interval '${OPEN_WINDOW}' ORDER BY check_in DESC LIMIT 1)
     RETURNING id, check_in, check_out`,
    [userId],
  );
  if (!r) throw new AppError(422, "Bạn chưa vào ca nên không thể ra ca");
  return r;
}

export async function listAttendance(opts: { from: string; to: string; userId?: number }) {
  const params: unknown[] = [opts.from, opts.to];
  let extra = "";
  if (opts.userId) { params.push(opts.userId); extra = `AND a.user_id = $${params.length}`; }
  return query<AttendanceRow>(
    `SELECT a.id, a.user_id, u.full_name, u.role, a.check_in, a.check_out,
            CASE WHEN a.check_out IS NULL THEN NULL ELSE round(extract(epoch FROM a.check_out - a.check_in) / 60)::int END AS minutes,
            (a.check_out IS NULL AND a.check_in <= now() - interval '${OPEN_WINDOW}') AS forgot
     FROM attendance a JOIN users u ON u.id = a.user_id
     WHERE (a.check_in AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN $1::date AND $2::date ${extra}
     ORDER BY a.check_in DESC`,
    params,
  );
}
