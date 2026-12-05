# QP-2: Xếp ca không trùng, chấm công không vào hai lần

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 3
- **Bài:** 2 (vừa)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** DC-3

## User story
Là **quản lý ca**, tôi muốn **lịch ca và bảng công khớp thực tế**, để **cuối tháng tính lương không cãi nhau**.

## Hiện trạng
- `POST /api/shifts` **đã chặn trùng** → chỉ cần viết test chứng minh.
- `POST /api/attendance/check-in` cho vào ca nhiều lần (lỗi thật) → viết test đỏ rồi sửa.

## Tiêu chí chấp nhận
- [ ] Cho trước ca 07:00–12:00 đã có · Khi xếp thêm ca 11:00–15:00 cùng người · Thì trả **409**.
- [ ] Cho trước nhân viên đang **Đang làm** · Khi bấm Vào ca lần nữa · Thì trả **409**, không thêm dòng chấm công.

## Việc kỹ thuật
- Biên thời gian: kết thúc 12:00 + bắt đầu 12:00 là **hợp lệ**, bắt đầu 11:59 là **trùng**.
- Chấm công: vào ca hai lần → **409**; ra ca khi chưa vào → **422**.

## Quy tắc nghiệp vụ
- Ca: 07:00–12:00 và 12:00–17:00. **Thay đổi giữa chừng:** thêm ca tối **17:00–22:00 vào cuối tuần**.
- Một nhân viên không có hai ca chồng giờ. Đang trong ca thì không vào ca lần nữa.

## Nghiệm thu
- [ ] Test chạy trên CSDL tạm, không đụng dữ liệu demo.

## Câu hỏi mở / giả định
- B4, B5 trong [docs/van-hanh.md](../van-hanh.md).
