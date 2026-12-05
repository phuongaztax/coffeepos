# QP-5: Rollback một lệnh và cảnh báo khi CoffeePOS sập

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Task · Cao · 3
- **Bài:** 2 (vừa)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-5, QP-4, DC-5

## User story
Là **quản lý ca**, tôi muốn **biết ngay khi màn bán hàng sập**, để **chuyển sang ghi tay kịp thời**.

## Tiêu chí chấp nhận
- [ ] Cho trước production vừa lên bản lỗi · Khi chạy `vercel rollback` · Thì bản trước chạy lại, `/api/health` **200**.
- [ ] Cho trước `/api/health` không trả 200 · Khi qua **2 phút** · Thì nhóm Telegram nhận tin báo.

## Việc kỹ thuật
- Thử rollback thật trên Vercel và **bấm giờ** từ lúc lỗi tới lúc bản trước chạy lại.
- Uptime Kuma **hoặc** workflow cron gọi `/api/health` mỗi phút; lỗi thì nhắn Telegram (token trong secret).
- Làm hỏng `/api/health` trên **preview** để thử cảnh báo.

## Nghiệm thu
- [ ] Ghi giờ đo và ảnh tin nhắn vào [docs/van-hanh.md](../van-hanh.md).

## Câu hỏi mở / giả định
- B8: cron của GitHub Actions có chu kỳ tối thiểu 5 phút và hay bị trễ → không đạt "2 phút". Đề xuất dùng **Uptime Kuma** (xem van-hanh.md).
