import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

const DEMO = [
  ["chuquan", "Chủ quán"], ["quanly", "Quản lý"], ["thungan1", "Thu ngân"], ["phache1", "Pha chế"],
];

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-900 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <div className="text-3xl font-bold">☕ CoffeePOS</div>
          <p className="mt-1 text-sm text-stone-400">Đăng nhập để bắt đầu ca làm</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <LoginForm />
        </div>
        <details className="mt-4 rounded-lg bg-stone-800 p-3 text-xs text-stone-300">
          <summary className="cursor-pointer">Tài khoản demo (mật khẩu: coffee123)</summary>
          <ul className="mt-2 grid grid-cols-2 gap-1">
            {DEMO.map(([u, r]) => <li key={u}><code className="text-amber-300">{u}</code> · {r}</li>)}
          </ul>
        </details>
      </div>
    </main>
  );
}
