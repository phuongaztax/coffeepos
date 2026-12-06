# Đặc tả CoffeePOS — Bài tập buổi 7-8

Nguồn: đề "Ba bài tập trên CoffeePOS — từ dễ tới khó" (Cybersoft, buổi 7-8). 15 ticket, 3 mức khó.
Code làm trên **bản fork `coffee-pos-node`**, mỗi ticket một pull request.

## Bối cảnh
- **Quy mô:** ~150 đơn/ngày, cao điểm 7h–9h; 2 quầy thu ngân (bài 3: thêm quầy thứ 3) + đơn GrabFood/ShopeeFood.
- **Nhân sự:** 1 chủ quán, 1 quản lý, 3 thu ngân, 3 pha chế (8 người, phần lớn part-time theo giờ).
- **Ca:** 07:00–12:00, 12:00–17:00; thêm ca tối 17:00–22:00 cuối tuần. Đóng ca 2 lần/ngày, lương trả hằng tháng.
- **Stack:** Node.js 22 (≥ 22.5 vì `node:sqlite`) + HTML/Bootstrap. Deploy Vercel qua `api/index.js`, có `/api/health`.

## Vai trò
| Vai | Làm gì | Nguồn |
|---|---|---|
| Thu ngân | Chọn món, size, thanh toán, in hóa đơn; đếm két, đóng ca | Bài 1, 3 |
| Pha chế | Nhận, Hoàn tất đơn ở `bar.html` | Bài 1, 2 |
| Quản lý | Xếp ca, xem chấm công; duyệt chênh lệch, tạo bảng lương | Bài 2, 3 |
| Chủ quán (admin) | Sửa giá, thêm món; duyệt bản mới trước khi lên production | Bài 1, 2 |
| Kỹ thuật | Theo dõi pipeline, quyết rollback | Bài 3 |
| Mọi nhân viên | Đăng nhập, Vào ca / Ra ca | Bài 1, 2 |

## Sơ đồ
- [Use case](diagrams/usecase.puml)
- [Một lượt bán](diagrams/sequence-ban-hang.puml)
- [Chuyển trạng thái đơn (QP-1)](diagrams/state-don-hang.puml)

## Bảng 15 ticket

| Ticket | Loại · Ưu tiên · Điểm | Việc | Trạng thái | Số đo | Còn dở |
|---|---|---|---|---|---|
| [BH-1](requirements/BH-1-tong-don-tu-gia-csdl.md) | Story · Cao · 3 | Tổng đơn tính từ giá trong CSDL | Chưa làm | | |
| [BH-2](requirements/BH-2-chan-du-lieu-sai-va-chua-dang-nhap.md) | Story · Cao · 3 | POST /api/orders chặn dữ liệu sai, chưa đăng nhập | Chưa làm | | |
| [BH-3](requirements/BH-3-bug-report-sua-gia-trong-request.md) | Task · Cao · 2 | Bug report: sửa giá trong request | Chưa làm | | |
| [BH-4](requirements/BH-4-ci-bao-ve-main.md) | Story · Cao · 2 | CI, bảo vệ main | Chưa làm | | |
| [BH-5](requirements/BH-5-smoke-test-sau-deploy.md) | Task · TB · 1 | Smoke test sau deploy | Chưa làm | | |
| [QP-1](requirements/QP-1-trang-thai-don-dung-luat.md) | Story · Cao · 3 | Trạng thái đơn đổi đúng luật | Chưa làm | | |
| [QP-2](requirements/QP-2-xep-ca-va-cham-cong.md) | Story · Cao · 3 | Xếp ca không trùng, chấm công 1 lần | Chưa làm | | |
| [QP-3](requirements/QP-3-e2e-ban-mot-ly.md) | Story · Cao · 3 | E2E bán một ly → quầy pha hoàn tất | Chưa làm | | |
| [QP-4](requirements/QP-4-preview-va-duyet-production.md) | Story · Cao · 5 | Preview mỗi PR, production chờ duyệt | Chưa làm | | |
| [QP-5](requirements/QP-5-rollback-va-canh-bao.md) | Task · Cao · 3 | Rollback một lệnh, cảnh báo khi sập | Chưa làm | | |
| [DC-1](requirements/DC-1-dong-ca-server-tinh-tien.md) | Story · Cao · 5 | Đóng ca: server tính tiền kỳ vọng | Chưa làm | | |
| [DC-2](requirements/DC-2-ma-don-khong-trung.md) | Story · Cao · 8 | Mã đơn không trùng khi đồng thời | Chưa làm | | |
| [DC-3](requirements/DC-3-luong-tu-cham-cong.md) | Story · Cao · 5 | Lương từ chấm công thật | Chưa làm | | |
| [DC-4](requirements/DC-4-pipeline-duoi-10-phut.md) | Story · Cao · 5 | Pipeline < 10 phút, chặn khi độ phủ giảm | Chưa làm | | |
| [DC-5](requirements/DC-5-regression-dem-va-dora.md) | Task · TB · 5 | Regression đêm + DORA | Chưa làm | | |

Ticket chỉ chuyển **Done** khi đạt đủ nghiệm thu. Đề khuyên: làm trọn bài 1 và bài 2 hơn làm dở cả ba.

## Yêu cầu thêm ngoài đề

| Mã | Tên | Trạng thái | Ưu tiên | Cập nhật |
|---|---|---|---|---|
| [REQ-008](requirements/REQ-008-giao-dien-web-nextjs.md) | Giao diện web Next.js (PostgreSQL) | Chờ nghiệm thu | Cao | 2026-12-05 |
| [REQ-009](requirements/REQ-009-anh-san-pham-va-huong-dan.md) | Ảnh sản phẩm + trang hướng dẫn sử dụng | Chờ nghiệm thu | Trung bình | 2026-12-06 |
| [REQ-010](requirements/REQ-010-sua-ten-nhom-mon.md) | Sửa tên, nhóm món | Chờ nghiệm thu | Trung bình | 2026-12-06 |
| [REQ-011](requirements/REQ-011-thanh-toan-vietqr-sepay.md) | Thanh toán chuyển khoản VietQR + SePay | Chờ nghiệm thu | Cao | 2026-12-06 |
| [REQ-012](requirements/REQ-012-quy-trinh-staging-production.md) | Quy trình nhánh, Staging → Production | Đang làm | Cao | 2026-12-06 |

## Câu chủ quán hỏi → ticket trả lời
| Câu hỏi | Ticket |
|---|---|
| "Sửa giá xong làm sao biết không tính sai?" | BH-1, BH-3 (+ giả định A8) |
| "Có cách nào chặn code lỗi trước khi lên máy bán hàng không?" | BH-4, BH-5 |
| "Tôi muốn bấm thử bản mới trước khi thu ngân dùng" | QP-4 |
| "Máy bán hàng sập thì ai báo?" | QP-5 |
| "Số chênh lệch cuối ca có tin được không?" | DC-1 |
| "Giờ cao điểm có đơn nào bị mất không?" | DC-2 |
| "Đội mình đang nhanh hay chậm so với trước?" | DC-5 |

## Giả định bài 1
Đề yêu cầu: *"Chỗ nào đề không nói, tự đặt giả định và ghi vào README."* Giả định bài 2 và 3 nằm ở [van-hanh.md](van-hanh.md).

| Mã | Giả định | Ảnh hưởng |
|---|---|---|
| A1 | Tiền là số nguyên VND, không có số lẻ. Tổng = Σ(đơn giá × số lượng). | BH-1 |
| A2 | Mã lỗi: chưa đăng nhập **401**; dữ liệu sai **422** (theo BH-2); đúng đăng nhập nhưng sai vai trò **403**. | BH-2, QP-1 |
| A3 | `authorize()` cho `POST /api/orders` chỉ yêu cầu **đã đăng nhập**, không chặn theo vai trò, đúng luật "chỉ nhân viên đã đăng nhập mới tạo được đơn". | BH-2 |
| A4 | Giá trong `products` là giá size thường. Size L = giá + **6.000đ/ly**, cộng vào đơn giá trước khi nhân số lượng. Ví dụ: 2 cà phê sữa đá size L = (29.000 + 6.000) × 2 = 70.000đ. | BH-1 |
| A5 | `qty` phải là số nguyên. `1.5`, `"2"`, `null`, thiếu trường → 422. | BH-1, BH-2 |
| A6 | `productId` không tồn tại → 422, không lưu đơn. | BH-2, BH-3 |
| A7 | Giới hạn 1–50 tính theo **tổng số ly của cùng một món** trong đơn (gửi 2 dòng cùng món thì cộng dồn). | BH-1 |
| A8 | `order_items` lưu **đơn giá tại lúc bán**, nên đổi giá sau đó không làm sai đơn cũ. | BH-3 |
| A9 | Đơn GrabFood/ShopeeFood do thu ngân nhập qua cùng `POST /api/orders`, chưa tích hợp API. | DC-2 |
