/** Health check khi deploy (REQ-012) — hàm thuần: đúng DB của môi trường + đủ migration. */
export type SucKhoe = { ok: boolean; pending: string[]; errors: string[] };

export function kiemTraSucKhoe(p: { expectedDb?: string; actualDb: string; files: string[]; applied: string[] }): SucKhoe {
  const errors: string[] = [];
  if (p.expectedDb && p.actualDb !== p.expectedDb) {
    errors.push(`Sai CSDL: đang dùng "${p.actualDb}", môi trường này phải là "${p.expectedDb}"`);
  }
  const done = new Set(p.applied);
  const pending = p.files.filter((f) => !done.has(f));
  if (pending.length) errors.push(`Còn ${pending.length} migration chưa chạy`);
  return { ok: errors.length === 0, pending, errors };
}
