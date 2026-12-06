import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { listProducts } from "@/lib/services/products";
import { imageUrl } from "@/lib/services/product-images";
import { Card, Loading, PageHeader } from "@/components/ui";
import { ProductTable, AddProductForm } from "./product-admin";

export const metadata: Metadata = { title: "Sản phẩm" };

async function Products() {
  const user = await requirePageUser(["cashier", "manager", "admin"]);
  const products = await listProducts();
  const isAdmin = user.role === "admin";
  const cats = [...new Set(products.map((p) => p.category))];
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <Card title={`${products.length} món`}>
        <ProductTable isAdmin={isAdmin} products={products.map((p) => ({ id: p.id, name: p.name, category: p.category, price: p.price, active: p.active, image: imageUrl(p.id, p.image_v) }))} />
      </Card>
      {isAdmin ? (
        <Card title="Thêm món"><AddProductForm categories={cats} /></Card>
      ) : (
        <Card><p className="text-sm text-stone-500">Chỉ <b>chủ quán</b> được sửa giá, thêm món và tải ảnh món. Size L tự cộng 6.000đ khi bán.</p></Card>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Sản phẩm" subtitle="Giá ở đây là giá bán size thường; máy chủ dùng giá này để tính mọi đơn." />
      <Suspense fallback={<Loading />}><Products /></Suspense>
    </>
  );
}
