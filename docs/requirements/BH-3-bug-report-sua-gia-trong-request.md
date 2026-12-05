# BH-3: Bug report — khách sửa giá món ngay trong request

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Task · Cao · 2
- **Bài:** 1 (dễ)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-1, BH-2

## User story
Là **chủ quán**, tôi muốn **giá bán chỉ do tôi đặt trong màn Sản phẩm**, để **không ai tự hạ giá ly cà phê**.

## Hiện trạng (lỗi thật)
`total = Σ(i.price × i.qty)` lấy `price` do trình duyệt gửi lên.

## Tiêu chí chấp nhận
- [ ] Cho trước cà phê sữa đá giá **29.000đ** trong CSDL · Khi gửi request với `price: 1000` · Thì đơn vẫn tính **29.000đ**.

## Việc kỹ thuật
- Tái hiện bằng **curl**.
- Viết `docs/bug-report.md` đủ mục: tiêu đề · môi trường · lệnh curl tái hiện · mong đợi · thực tế · bằng chứng.
- Ghi **severity** và **priority**, mỗi cái giải thích một câu vì sao.
- Thêm test tái hiện, rồi sửa để server tự đọc giá từ bảng `products`.

## Nghiệm thu
- [ ] Test tái hiện **đỏ trước khi sửa, xanh sau khi sửa**.
- [ ] Bug report có lệnh curl chạy lại được ngay.
