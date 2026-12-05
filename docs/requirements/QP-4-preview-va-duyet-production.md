# QP-4: Bản xem trước cho mỗi PR, production chờ duyệt

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 5
- **Bài:** 2 (vừa)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-5, QP-5

## User story
Là **chủ quán**, tôi muốn **bấm thử bản mới trước khi thu ngân dùng**, để **tự quyết lúc nào cho lên**.

## Hiện trạng
Deploy Vercel bằng tay, chưa có bản xem trước (đang dùng `vercel.json` + `api/index.js`).

## Tiêu chí chấp nhận
- [ ] Cho trước mở pull request · Khi pipeline chạy xong · Thì có **link Vercel preview riêng cho PR**, production chưa đổi.
- [ ] Cho trước merge và chủ quán bấm **Approve** · Khi job production chạy · Thì production chạy **đúng commit đã xem ở preview**.

## Việc kỹ thuật
- `.github/workflows/deploy.yml` dùng GitHub Actions + Vercel CLI:
  - PR → `vercel deploy` (preview) + chạy smoke (BH-5) trên link preview; link tự gắn vào PR.
  - `main` → GitHub **environment `production`** có người duyệt → `vercel deploy --prod`.
- Token Vercel để trong GitHub Secrets.

## Nghiệm thu
- [ ] Ảnh chụp job chờ duyệt và **mã commit trùng với preview**.

## Câu hỏi mở / giả định
- B6, B7 trong [docs/van-hanh.md](../van-hanh.md).
