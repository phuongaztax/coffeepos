# QP-1: Trạng thái đơn chỉ đổi theo đúng luật

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 3
- **Bài:** 2 (vừa)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** QP-3

## User story
Là **nhân viên quầy pha**, tôi muốn **trạng thái đơn luôn đúng thực tế**, để **không pha một ly khách đã hủy**.

## Hiện trạng (lỗi thật)
`PATCH /api/orders/:id/status` ghi thẳng mọi chuỗi gửi lên (kể cả `"abc"`), không kiểm quyền.

## Tiêu chí chấp nhận
- [ ] Cho trước đơn đang **Hoàn tất** · Khi gửi status **Đã hủy** · Thì trả **409**, trạng thái giữ nguyên.
- [ ] Cho trước đơn **Chờ pha** · Khi quầy pha bấm **Nhận** · Thì chuyển sang **Đang pha**.

## Việc kỹ thuật
- Sơ đồ chuyển trạng thái: [diagrams/state-don-hang.puml](../diagrams/state-don-hang.puml). Đủ 4 trạng thái và ghi vai nào được bấm bước nào.
- Test: mỗi bước hợp lệ một test, mỗi bước bị cấm một test, chuỗi lạ trả **422**.
- Sửa route: kiểm tra quyền và luật chuyển trạng thái.

## Quy tắc nghiệp vụ
- Chờ pha → Đang pha → Hoàn tất.
- Chờ pha → Đã hủy (chỉ khi còn Chờ pha).
- Hoàn tất thì không hủy được.

## Nghiệm thu
- [ ] Màn `bar.html` vẫn chạy đúng sau khi sửa route.

## Câu hỏi mở / giả định
- B1, B2, B3 trong [docs/van-hanh.md](../van-hanh.md).
