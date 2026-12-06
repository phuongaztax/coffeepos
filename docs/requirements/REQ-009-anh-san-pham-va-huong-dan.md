# REQ-009: Ảnh sản phẩm và trang hướng dẫn sử dụng

- **Trạng thái:** Chờ nghiệm thu
- **Ưu tiên:** Trung bình
- **Tạo:** 2026-12-06
- **Cập nhật:** 2026-12-06
- **Liên quan:** REQ-008

## Mô tả
Chủ dự án yêu cầu: "làm thêm mục hướng dẫn sử dụng và cho tải ảnh sản phẩm lên".

## Người dùng / vai trò
- Chủ quán: tải, đổi, xóa ảnh món.
- Mọi nhân viên: xem ảnh món (màn Sản phẩm, Bán hàng) và đọc hướng dẫn.

## Tiêu chí chấp nhận
- [x] Chủ quán tải ảnh JPG/PNG/WebP cho một món ở màn Sản phẩm → ảnh hiện ở bảng Sản phẩm và ở ô món màn Bán hàng.
- [x] Ảnh được thu nhỏ trên trình duyệt (cạnh dài ≤ 800px) trước khi gửi; máy chủ từ chối file > 1MB → 422.
- [x] Máy chủ kiểm tra nội dung file thật (chữ ký JPG/PNG/WebP), không tin phần đuôi hay `Content-Type` client gửi → file khác 422.
- [x] Thu ngân, quản lý, pha chế tải ảnh → 403; chưa đăng nhập → 401; món không tồn tại → 404.
- [x] Chủ quán xóa được ảnh; món không ảnh vẫn bán bình thường.
- [x] Ảnh lưu trong PostgreSQL (bảng `product_images`) nên không mất khi deploy lại container.
- [x] Trang `/huong-dan` mở được với mọi vai, có trong menu; phần của vai đang đăng nhập hiện đầu tiên.

Kiểm thử: `web/test/api/product-images.test.ts` (12 test), `web/test/e2e/anh-san-pham.spec.ts`, `web/test/e2e/huong-dan.spec.ts`.

## Quy tắc nghiệp vụ
- Quyền tải ảnh giống quyền sửa giá: chỉ chủ quán (đề xuất).
- Giới hạn 1MB/ảnh, chỉ JPG/PNG/WebP (đề xuất).

## Ngoài phạm vi
- Nhiều ảnh cho một món, cắt/xoay ảnh, CDN.

## Câu hỏi mở
- Quản lý có được đổi ảnh món không? Hiện để chỉ chủ quán.
