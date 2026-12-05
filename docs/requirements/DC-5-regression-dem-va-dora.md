# DC-5: Regression đêm và bốn chỉ số DORA của CoffeePOS

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Task · Trung bình · 5
- **Bài:** 3 (khó)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** QP-5, DC-4

## User story
Là **trưởng nhóm kỹ thuật**, tôi muốn **thấy đội đang nhanh và ổn định cỡ nào**, để **biết cần cải thiện chỗ nào**.

## Tiêu chí chấp nhận
- [ ] Cho trước một tháng lịch sử pipeline · Khi chạy script báo cáo · Thì ra **bốn chỉ số DORA** và **tỉ lệ test pass**.

## Việc kỹ thuật
- `.github/workflows/nightly.yml`: cron chạy toàn bộ test lúc **2 giờ sáng** trên production clone; đỏ thì nhắn nhóm kèm link log.
- Script đọc lịch sử GitHub Actions và nhãn sự cố, tính: tần suất deploy · lead time · tỉ lệ deploy lỗi · thời gian khôi phục.
- Báo cáo `docs/dora.md`: DORA + độ phủ + số lỗi theo severity.

## Nghiệm thu
- [ ] Báo cáo một trang, mỗi số có cách tính đi kèm.

## Câu hỏi mở / giả định
- C6, C7 trong [docs/van-hanh.md](../van-hanh.md).
