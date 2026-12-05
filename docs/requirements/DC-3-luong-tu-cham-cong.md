# DC-3: Lương tính từ chấm công thật, không cố định 168 giờ

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 5
- **Bài:** 3 (khó)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** QP-2

## User story
Là **nhân viên part-time**, tôi muốn **được trả đúng số giờ đã làm**, để **không phải đi đối chiếu sổ tay**.

## Hiện trạng (lỗi thật)
`POST /api/payroll/generate` gán `hours = 168` cho mọi người và `period` mặc định `"2026-08"`.

## Tiêu chí chấp nhận
- [ ] Cho trước làm 92 giờ, lương 40.000đ/giờ · Khi quản lý bấm Tạo bảng lương · Thì lương cơ bản **3.680.000đ**.
- [ ] Cho trước ca 22:00–02:00 · Khi tính giờ · Thì được **4 giờ**, không ra số âm.

## Việc kỹ thuật
- Tách `tinhGio()` và `tinhLuong()` trong `lib/luong.js`.
- Ca biên: qua nửa đêm · quên ra ca · đúng 8 giờ · 8 giờ 1 phút.
- Bắt buộc gửi `period`, thiếu thì **422**.

## Quy tắc nghiệp vụ
- Lương = giờ chấm công × lương giờ; giờ tăng ca × 1,5.

## Nghiệm thu
- [ ] Bảng lương tháng mẫu khớp bảng tính tay từng người.

## Câu hỏi mở / giả định
- C3, C4, C5 trong [docs/van-hanh.md](../van-hanh.md).
