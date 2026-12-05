# BH-4: CI cho coffee-pos-node, main được bảo vệ

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 2
- **Bài:** 1 (dễ)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-1, BH-2, DC-4

## User story
Là **chủ quán**, tôi muốn **code lỗi không lên được CoffeePOS**, để **giờ mở cửa không bị trắng màn bán hàng**.

## Tiêu chí chấp nhận
- [ ] Cho trước một test đang đỏ · Khi mở pull request · Thì nút **Merge bị khóa**.
- [ ] Cho trước mọi test xanh · Khi mở pull request · Thì merge được trong **dưới 5 phút**.

## Việc kỹ thuật
- `.github/workflows/ci.yml`: checkout → setup-node **22** → `npm ci` → `npm test`.
- Ghi rõ vì sao Node 20 đỏ ngay bước `import node:sqlite` (`node:sqlite` chỉ có từ Node **22.5**).
- Bật branch protection cho `main`: bắt buộc check CI xanh mới merge.

## Nghiệm thu
- [ ] Ảnh chụp pull request có test đỏ bị chặn merge.
