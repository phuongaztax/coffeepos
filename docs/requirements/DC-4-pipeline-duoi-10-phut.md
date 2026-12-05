# DC-4: Pipeline đầy đủ dưới 10 phút, chặn khi độ phủ giảm

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 5
- **Bài:** 3 (khó)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-4, QP-3

## User story
Là **lập trình viên trong đội**, tôi muốn **biết kết quả kiểm tra trong vài phút**, để **không ngồi chờ rồi bỏ qua CI**.

## Tiêu chí chấp nhận
- [ ] Cho trước mở pull request · Khi pipeline chạy · Thì unit · integration · E2E xong **dưới 10 phút**.
- [ ] Cho trước PR làm độ phủ `lib/` giảm **dưới 80%** · Khi pipeline chạy · Thì job coverage **đỏ**.

## Việc kỹ thuật
- Chia job song song: unit và integration chạy cùng lúc, E2E chạy sau.
- Cache npm và trình duyệt Playwright.
- Độ phủ: `node --test --experimental-test-coverage` cho `lib/`, ngưỡng 80%, ghi lý do chọn con số.

## Nghiệm thu
- [ ] Ba pull request liên tiếp đều dưới 10 phút.
