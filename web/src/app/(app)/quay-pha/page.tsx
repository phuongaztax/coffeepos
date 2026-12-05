import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { barBoard } from "@/lib/services/orders";
import { Loading, PageHeader } from "@/components/ui";
import { BarBoard } from "./bar-board";

export const metadata: Metadata = { title: "Quầy pha" };

async function Board() {
  const user = await requirePageUser(["barista", "cashier", "manager", "admin"]);
  const board = await barBoard();
  return <BarBoard role={user.role} board={JSON.parse(JSON.stringify(board))} />;
}

export default function Page() {
  return (
    <>
      <PageHeader title="Quầy pha" subtitle="Tự cập nhật mỗi 5 giây. Nhận đơn → Hoàn tất; chỉ hủy được khi còn Chờ pha." />
      <Suspense fallback={<Loading />}><Board /></Suspense>
    </>
  );
}
