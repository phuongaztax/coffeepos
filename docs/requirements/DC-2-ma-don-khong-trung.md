# DC-2: Mã đơn không trùng khi nhiều máy bán cùng lúc

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 8
- **Bài:** 3 (khó)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-2, DC-1

## User story
Là **chủ quán có hai quầy và đơn từ app**, tôi muốn **mọi đơn đều lưu được**, để **không mất đơn giờ cao điểm**.

## Hiện trạng (lỗi thật)
Mã đơn = `"CP-"` + 6 số cuối của `Date.now()` → hai đơn cùng mili giây trùng mã, vi phạm UNIQUE, trả **500**.

## Tiêu chí chấp nhận
- [ ] Cho trước hai quầy và app cùng tạo đơn · Khi **200** request đồng thời · Thì đủ 200 đơn, 200 mã khác nhau, không lỗi 500.
- [ ] **Thay đổi giữa chừng:** mở thêm quầy thứ ba → test đồng thời phải chạy với **300 đơn**.

## Việc kỹ thuật
- Test đồng thời **đỏ trên mã gốc**, ghi số đơn bị mất.
- Sửa: mã sinh từ id tự tăng hoặc chuỗi ngẫu nhiên đủ dài.

## Nghiệm thu
- [ ] 3 lần chạy liên tiếp: 300/300 đơn, 0 lỗi 500 (đề gốc là 200/200, nâng lên 300 theo thay đổi).
