# REQ-007: Kiểm thử và chặn code lỗi trước khi triển khai

> **Đã hủy 2026-12-05:** viết từ giả định trước khi có đề bài chính thức (PDF buổi 7-8). Xem BH-4, BH-5, QP-4, DC-4.

- **Trạng thái:** Đã hủy
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Thay bằng:** BH-4, BH-5, QP-4, DC-4
- **Liên quan:** REQ-002, REQ-003, REQ-004

## Mô tả
Yêu cầu phi chức năng, từ hai câu hỏi của chủ quán:
- "Sửa giá xong làm sao biết không tính sai?"
- "Có cách nào chặn code lỗi trước khi lên máy bán hàng không?"

## Người dùng / vai trò
Chủ quán (người hỏi), đội phát triển (người làm).

## Tiêu chí chấp nhận
- [ ] Có test tự động cho cách tính tổng tiền: giá từ DB, phụ thu size L, nhiều món, biên `qty` 1 và 50.
- [ ] Có integration test cho `POST /api/orders`: chưa đăng nhập (401), `qty` âm (400), đơn rỗng (400), `price` client sai.
- [ ] Có test: sửa giá rồi tạo đơn → tổng theo giá mới.
- [ ] Test tự chạy trước khi deploy lên Vercel; test fail thì **không deploy** (đề xuất: GitHub Actions hoặc Vercel build).
- [ ] Sau deploy, `GET /api/health` trả OK.

## Quy tắc nghiệp vụ
- Không có thay đổi nào lên máy bán hàng nếu test không qua.

## Ngoài phạm vi
- Kiểm thử hiệu năng tải (150 đơn/ngày là tải thấp).

## Câu hỏi mở
- Mã nguồn đang ở đâu (repo GitHub nào) để gắn bước chạy test trước deploy?
- Dùng công cụ test nào đang có trong `coffee-pos-node` (vd. `node --test`)?
