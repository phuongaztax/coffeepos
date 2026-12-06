import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { requirePageUser } from "@/lib/auth";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { Card, Loading, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Hướng dẫn sử dụng" };

type Phan = { role: Role; intro: string; buoc: { tieuDe: string; href?: string; noiDung: ReactNode }[] };

const PHAN: Phan[] = [
  {
    role: "cashier",
    intro: "Mở két, bán hàng, đóng ca.",
    buoc: [
      { tieuDe: "Vào ca", href: "/cham-cong", noiDung: <>Mở <b>Chấm công</b> → bấm <b>Vào ca</b>. Hết ca nhớ bấm <b>Ra ca</b>, quên ra ca thì lần đó không được tính lương.</> },
      { tieuDe: "Mở két", href: "/ket", noiDung: <>Mở <b>Két &amp; đóng ca</b> → chọn quầy → nhập tiền đầu ca (mặc định 500.000đ) → <b>Mở két</b>. Chưa mở két thì không bán được đơn tiền mặt ở quầy đó.</> },
      { tieuDe: "Bán hàng", href: "/ban-hang", noiDung: (
        <ol className="list-decimal space-y-1 pl-5">
          <li>Chọn <b>nguồn đơn</b>: Quầy 1, Quầy 2, GrabFood hoặc ShopeeFood. Máy nhớ quầy đã chọn cho lần sau.</li>
          <li>Bấm vào món để thêm vào giỏ; bấm lần nữa để tăng số ly. Tìm nhanh bằng ô tìm kiếm hoặc nút nhóm món.</li>
          <li>Trong giỏ: chọn size <b>M</b> hoặc <b>L</b> (L cộng 6.000đ), bấm <b>−</b>/<b>+</b> hoặc gõ số ly (1–50 ly mỗi món), <b>✕</b> để bỏ món.</li>
          <li>Chọn <b>Tiền mặt</b> hoặc <b>Chuyển khoản</b> (đơn GrabFood/ShopeeFood tự ghi là thanh toán qua app) → bấm <b>Thanh toán</b>.</li>
          <li>Màn hóa đơn hiện mã đơn dạng <code>CP-YYMMDD-NNNN</code>; bấm <b>In hóa đơn</b> nếu cần, rồi <b>+ Đơn mới</b>.</li>
        </ol>
      ) },
      { tieuDe: "Khách chuyển khoản (VietQR)", noiDung: (
        <ol className="list-decimal space-y-1 pl-5">
          <li>Chọn <b>Chuyển khoản</b> → <b>Thanh toán</b>. Màn hóa đơn hiện <b>mã QR</b> đã có sẵn số tiền và nội dung <code>CP…</code>.</li>
          <li>Khách quét mã bằng app ngân hàng, <b>không sửa nội dung</b>. Tiền về thì màn hình tự hiện <b>✓ Đã nhận tiền</b> và đơn mới sang Quầy pha.</li>
          <li>Mã có hạn <b>10 phút</b>; hết hạn đơn tự hủy. Khách đổi ý thì bấm <b>Hủy đơn</b>.</li>
          <li>Khách chuyển thiếu/thừa hoặc sai nội dung: đơn chờ quản lý duyệt ở màn <b>Đối soát CK</b>.</li>
        </ol>
      ) },
      { tieuDe: "Tổng tiền do máy chủ tính", noiDung: <>Giá lấy từ bảng Sản phẩm; số trên màn hình chỉ để xem trước. Món vừa bị ngừng bán sẽ bị từ chối, giỏ hàng được giữ nguyên để bạn bỏ món đó rồi thanh toán lại.</> },
      { tieuDe: "Tra cứu đơn", href: "/don-hang", noiDung: <>Màn <b>Đơn hàng</b>: tìm theo mã, lọc theo ngày, trạng thái, nguồn.</> },
      { tieuDe: "Hủy đơn", href: "/quay-pha", noiDung: <>Ở <b>Quầy pha</b>, đơn còn <b>Chờ pha</b> có nút <b>Hủy</b>. Đơn đã Nhận hoặc Hoàn tất thì không hủy được.</> },
      { tieuDe: "Đóng ca", href: "/ket", noiDung: <>Đếm tiền trong két → nhập số đếm được → <b>Đóng két</b>. Máy chủ tự tính tiền phải có (đầu ca + tiền mặt đã bán, trừ đơn hủy). Thiếu quá 20.000đ thì phiên két chờ quản lý duyệt.</> },
    ],
  },
  {
    role: "barista",
    intro: "Nhận đơn và báo hoàn tất ở Quầy pha.",
    buoc: [
      { tieuDe: "Vào ca", href: "/cham-cong", noiDung: <>Mở <b>Chấm công</b> → <b>Vào ca</b>; hết ca bấm <b>Ra ca</b>.</> },
      { tieuDe: "Quầy pha", href: "/quay-pha", noiDung: (
        <ol className="list-decimal space-y-1 pl-5">
          <li>Cột <b>Chờ pha</b>: đơn mới, cũ nhất ở trên. Bấm <b>Nhận</b> khi bắt đầu pha → đơn sang cột <b>Đang pha</b>.</li>
          <li>Pha xong bấm <b>Hoàn tất</b> → đơn sang cột <b>Hoàn tất</b> (20 đơn gần nhất trong ngày).</li>
          <li>Không bỏ qua bước được: đơn Chờ pha phải <b>Nhận</b> trước rồi mới <b>Hoàn tất</b>.</li>
        </ol>
      ) },
      { tieuDe: "Xem lịch ca", href: "/ca-lam", noiDung: <>Màn <b>Lịch ca</b> cho biết ca của bạn trong tuần.</> },
    ],
  },
  {
    role: "manager",
    intro: "Xếp ca, duyệt két, bảng lương, báo cáo. Quản lý làm được mọi việc của thu ngân và pha chế.",
    buoc: [
      { tieuDe: "Xếp ca", href: "/ca-lam", noiDung: <>Màn <b>Lịch ca</b> → chọn người, ngày, giờ, vị trí → <b>Xếp ca</b>. Một người không thể có hai ca trùng giờ.</> },
      { tieuDe: "Duyệt két thiếu tiền", href: "/ket", noiDung: <>Phiên két thiếu quá 20.000đ hiện ở mục chờ duyệt. Kiểm tra lý do với thu ngân rồi bấm <b>Duyệt</b>.</> },
      { tieuDe: "Đối soát chuyển khoản", href: "/doi-soat", noiDung: <>Giao dịch không tự khớp (chuyển thiếu/thừa, sai nội dung, tiền về sau khi đơn hết hạn) hiện ở mục <b>Cần xử lý</b>. Bấm <b>Xác nhận đơn</b> để chấp nhận số tiền và cho đơn sang Quầy pha, hoặc <b>Đã xử lý…</b> kèm ghi chú (vd đã hoàn tiền). Tiền đã vào tài khoản mà hệ thống chưa nhận: mở đơn → <b>Xác nhận đã nhận tiền</b>.</> },
      { tieuDe: "Bảng lương", href: "/luong", noiDung: <>Chọn kỳ lương (tháng) → <b>Tạo / tính lại bảng lương</b>. Lương = giờ làm × lương giờ; phần vượt 8 giờ mỗi lần chấm công tính × 1,5. Lần quên ra ca không được tính giờ.</> },
      { tieuDe: "Báo cáo", href: "/bao-cao", noiDung: <>Doanh thu theo ngày, đơn theo giờ, món bán chạy, tỉ lệ nguồn đơn. Doanh thu không tính đơn đã hủy.</> },
    ],
  },
  {
    role: "admin",
    intro: "Quản lý món, giá, ảnh món; xem mọi báo cáo.",
    buoc: [
      { tieuDe: "Thêm món, sửa giá", href: "/san-pham", noiDung: <>Màn <b>Sản phẩm</b> → khung <b>Thêm món</b> (tên, nhóm, giá size M). Bấm <b>Sửa giá</b> ở từng dòng để đổi giá; giá làm tròn tới nghìn đồng. Size L luôn cộng 6.000đ. Gõ sai tên thì bấm <b>✎ Sửa tên</b> dưới tên món để sửa tên và nhóm (hóa đơn cũ cũng hiện tên mới, giá cũ giữ nguyên).</> },
      { tieuDe: "Tải ảnh món", href: "/san-pham", noiDung: <>Bấm <b>Tải ảnh</b> ở cột Ảnh → chọn ảnh JPG, PNG hoặc WebP. Ảnh được tự thu nhỏ trước khi gửi và hiện ngay trên màn Bán hàng. <b>Đổi ảnh</b>/<b>Xóa ảnh</b> ở cùng chỗ.</> },
      { tieuDe: "Ngừng bán", href: "/san-pham", noiDung: <>Bấm <b>Ngừng bán</b>: món ẩn khỏi màn Bán hàng và máy chủ từ chối mọi đơn có món đó. Bấm <b>Bán lại</b> để mở lại.</> },
      { tieuDe: "Theo dõi", href: "/bao-cao", noiDung: <>Báo cáo, bảng lương, két và mọi màn của quản lý.</> },
    ],
  },
];

async function NoiDung() {
  const user = await requirePageUser();
  const sorted = [...PHAN].sort((a, b) => Number(b.role === user.role) - Number(a.role === user.role));
  return (
    <div className="space-y-6">
      <nav aria-label="Mục lục" className="flex flex-wrap gap-2 text-sm">
        {sorted.map((p) => (
          <a key={p.role} href={`#${p.role}`}
            className={`rounded-full border px-3 py-1 ${p.role === user.role ? "border-amber-600 bg-amber-50 text-amber-900" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}>
            {ROLE_LABEL[p.role]}{p.role === user.role ? " (bạn)" : ""}
          </a>
        ))}
      </nav>
      {sorted.map((p) => (
        <div key={p.role} id={p.role} className="scroll-mt-4">
          <Card title={`${ROLE_LABEL[p.role]}${p.role === user.role ? " — vai của bạn" : ""}`}>
            <p className="mb-4 text-sm text-stone-600">{p.intro}</p>
            <ol className="space-y-4">
              {p.buoc.map((b, i) => (
                <li key={b.tieuDe} className="grid grid-cols-[2rem_1fr] gap-x-3">
                  <span className="grid size-7 place-items-center rounded-full bg-stone-100 text-sm font-semibold text-stone-700">{i + 1}</span>
                  <div>
                    <h3 className="font-medium text-stone-900">
                      {b.tieuDe}
                      {b.href && <Link href={b.href} className="ml-2 text-sm font-normal text-amber-700 hover:underline">Mở màn này →</Link>}
                    </h3>
                    <div className="mt-1 text-sm leading-relaxed text-stone-700">{b.noiDung}</div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      ))}
      <Card title="Gặp lỗi?">
        <ul className="list-disc space-y-1 pl-5 text-sm text-stone-700">
          <li>Màn hình báo lỗi lạ: bấm <b>Ctrl+F5</b> (điện thoại: kéo xuống để tải lại).</li>
          <li>&quot;Chưa mở két&quot;: vào <b>Két &amp; đóng ca</b> mở két cho đúng quầy, hoặc chọn Chuyển khoản.</li>
          <li>Không vào được màn nào đó: vai của bạn không có quyền, nhờ quản lý hoặc chủ quán.</li>
          <li>Quên mật khẩu: báo chủ quán đặt lại.</li>
        </ul>
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Hướng dẫn sử dụng" subtitle="Các bước làm việc hằng ngày theo từng vai. Phần của bạn ở đầu trang." />
      <Suspense fallback={<Loading />}><NoiDung /></Suspense>
    </>
  );
}
