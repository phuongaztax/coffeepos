import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { listProducts } from "@/lib/services/products";
import { imageUrl } from "@/lib/services/product-images";
import { openSessions } from "@/lib/services/cash";
import { Loading } from "@/components/ui";
import { PosClient } from "./pos-client";

export const metadata: Metadata = { title: "Bán hàng" };

async function Pos() {
  await requirePageUser(["cashier", "manager", "admin"]);
  const [products, sessions] = await Promise.all([listProducts({ activeOnly: true }), openSessions()]);
  return (
    <PosClient
      products={products.map((p) => ({ id: p.id, name: p.name, category: p.category, price: p.price, image: imageUrl(p.id, p.image_v) }))}
      openCounters={sessions.map((s) => s.counter)}
    />
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Pos /></Suspense>;
}
