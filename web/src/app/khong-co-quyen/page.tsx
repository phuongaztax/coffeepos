import Link from "next/link";
import { btn } from "@/components/ui";

export default function Forbidden() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="text-5xl">🔒</div>
      <h1 className="text-xl font-semibold">Bạn không có quyền vào trang này</h1>
      <p className="text-sm text-stone-500">Trang này dành cho vai trò khác. Liên hệ quản lý nếu cần quyền.</p>
      <Link href="/" className={btn.primary}>Về trang của tôi</Link>
    </main>
  );
}
