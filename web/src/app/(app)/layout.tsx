import { Suspense } from "react";
import { getUser } from "@/lib/auth";
import { NAV, ROLE_LABEL } from "@/lib/roles";
import { SidebarNav } from "@/components/sidebar";
import { logout } from "../dang-nhap/actions";

async function UserPanel() {
  const user = await getUser();
  if (!user) return null;
  const items = NAV.filter((n) => n.roles.includes(user.role));
  return (
    <>
      <div className="flex items-center justify-between gap-2 px-2 text-xs text-stone-400 md:hidden">
        <span><span className="font-medium text-white">{user.name}</span> · {ROLE_LABEL[user.role]}</span>
        <form action={logout}><button className="underline hover:text-white">Đăng xuất</button></form>
      </div>
      <SidebarNav items={items} />
      <div className="mt-auto hidden border-t border-stone-800 pt-4 md:block">
        <div className="text-sm font-medium text-white">{user.name}</div>
        <div className="text-xs text-stone-400">{ROLE_LABEL[user.role]}</div>
        <form action={logout} className="mt-3">
          <button className="text-xs text-stone-400 underline hover:text-white">Đăng xuất</button>
        </form>
      </div>
    </>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 bg-stone-900 p-3 md:sticky md:top-0 md:h-screen md:w-56 md:p-4 print:hidden">
        <div className="px-2 text-lg font-bold text-white">☕ CoffeePOS</div>
        <Suspense fallback={<div className="h-10 animate-pulse rounded bg-stone-800 md:h-40" />}>
          <UserPanel />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8 print:p-0">{children}</main>
    </div>
  );
}
