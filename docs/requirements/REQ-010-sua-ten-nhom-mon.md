# REQ-010: Sửa tên và nhóm món

- **Trạng thái:** Chờ nghiệm thu
- **Ưu tiên:** Trung bình
- **Tạo:** 2026-12-06
- **Cập nhật:** 2026-12-06
- **Liên quan:** REQ-009

## Mô tả
Chủ dự án hỏi: "nếu gõ sai tên sản phẩm thì có sửa được không". Màn Sản phẩm mới có Sửa giá, chưa sửa được tên.

## Người dùng / vai trò
Chủ quán (giống quyền sửa giá).

## Tiêu chí chấp nhận
- [x] Chủ quán bấm **Sửa** ở dòng món → sửa tên, nhóm → **Lưu** → bảng Sản phẩm và màn Bán hàng hiện tên mới.
- [x] Tên hoặc nhóm để trống → báo lỗi, không lưu.
- [x] Trùng tên món khác → báo "Đã có món …", không lưu.
- [x] Thu ngân, quản lý không thấy nút Sửa; máy chủ cũng từ chối nếu gọi thẳng.
- [x] Giá trong đơn cũ giữ nguyên.

## Quy tắc nghiệp vụ
- Đơn cũ lưu mã món, không lưu tên → hóa đơn/báo cáo cũ hiện **tên mới** (hợp với mục đích sửa lỗi gõ). (đề xuất)
- Tên tối đa 80 ký tự, bỏ khoảng trắng thừa. (đề xuất)

## Ngoài phạm vi
- Lưu lịch sử đổi tên; giữ tên cũ trên hóa đơn cũ.

## Câu hỏi mở
- Có cần hóa đơn cũ giữ tên lúc bán không? Hiện: không.
