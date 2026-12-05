---
name: update-docs
description: Ghi nhận yêu cầu mới hoặc thay đổi yêu cầu vào thư mục docs/ và đồng bộ CLAUDE.md. Dùng khi người dùng đưa yêu cầu, tính năng, đặc tả, quy tắc nghiệp vụ mới, sửa/hủy một yêu cầu cũ, hoặc gõ /update-docs.
---

# Cập nhật docs khi có yêu cầu mới

Mục tiêu: mọi yêu cầu của người dùng đều được lưu thành tài liệu trong `docs/` trước khi code, để đặc tả luôn là nguồn sự thật của dự án.

## Cấu trúc docs/

Tạo các file/thư mục sau nếu chưa có (không tạo trước những gì chưa cần):

```
docs/
├── README.md              # Mục lục: bảng danh sách mọi yêu cầu
├── CHANGELOG.md           # Nhật ký thay đổi đặc tả, mới nhất ở trên
└── requirements/
    └── REQ-001-<slug>.md  # Mỗi yêu cầu một file
```

- Nếu đề bài / backlog đã có mã ticket (vd `BH-1`, `QP-2`, `DC-3`), **dùng đúng mã đó** làm tên file (`BH-1-<slug>.md`) và giữ nguyên user story, tiêu chí Cho trước/Khi/Thì, nghiệm thu của đề.
- Nếu chưa có mã: `REQ-` + số 3 chữ số, tăng dần, không dùng lại số đã có (kể cả yêu cầu đã hủy).
- Giả định cho chỗ đề không nói: ghi vào file đề chỉ định (hiện tại: `docs/README.md` cho bài 1, `docs/van-hanh.md` cho bài 2-3), đánh mã A*/B*/C*.
- `<slug>`: tiếng Việt không dấu, chữ thường, nối bằng `-` (vd. `REQ-003-thanh-toan-qr.md`).

## Quy trình

1. **Đọc hiện trạng**: đọc `docs/README.md` và các file `docs/requirements/` liên quan để biết yêu cầu này là mới, bổ sung, hay mâu thuẫn với yêu cầu đã có.
2. **Làm rõ khi cần**: nếu yêu cầu mơ hồ ở điểm ảnh hưởng thiết kế (ai dùng, dữ liệu gì, quy tắc tính toán...), hỏi người dùng tối đa 3 câu ngắn. Điểm nhỏ thì ghi vào mục "Câu hỏi mở" thay vì hỏi.
3. **Ghi tài liệu**:
   - Yêu cầu mới → tạo file `REQ-xxx` theo mẫu bên dưới.
   - Sửa yêu cầu cũ → sửa trực tiếp file đó, tăng "Cập nhật", ghi lý do vào CHANGELOG.
   - Hủy yêu cầu → đổi trạng thái thành `Đã hủy`, giữ nguyên file.
   - Mâu thuẫn với yêu cầu cũ → báo người dùng và hỏi lấy cái nào, không tự quyết.
4. **Cập nhật mục lục** `docs/README.md` (bảng: Mã | Tên | Trạng thái | Ưu tiên | Cập nhật).
5. **Ghi CHANGELOG** `docs/CHANGELOG.md`: `## YYYY-MM-DD` rồi gạch đầu dòng `Thêm/Sửa/Hủy REQ-xxx: <tóm tắt>`.
6. **Đồng bộ CLAUDE.md** chỉ khi yêu cầu chốt điều mang tính toàn dự án: tech stack, lệnh chạy/build/test, quy ước code, cấu trúc thư mục. Thay phần `_TBD_` tương ứng; không chép nội dung yêu cầu chi tiết vào CLAUDE.md.
7. **Báo lại** người dùng: file nào đã tạo/sửa, và các câu hỏi mở còn lại.

## Mẫu file yêu cầu

```markdown
# REQ-xxx: <Tên yêu cầu>

- **Trạng thái:** Nháp | Đã chốt | Đang làm | Hoàn thành | Đã hủy
- **Ưu tiên:** Cao | Trung bình | Thấp
- **Tạo:** YYYY-MM-DD
- **Cập nhật:** YYYY-MM-DD
- **Liên quan:** REQ-yyy (nếu có)

## Mô tả
<Người dùng cần gì và vì sao, viết theo lời người dùng.>

## Người dùng / vai trò
<Thu ngân, pha chế, quản lý...>

## Tiêu chí chấp nhận
- [ ] <Điều kiện kiểm tra được>

## Quy tắc nghiệp vụ
- <Công thức, giới hạn, trường hợp đặc biệt>

## Ngoài phạm vi
- <Những gì yêu cầu này không bao gồm>

## Câu hỏi mở
- <Điểm chưa rõ, chờ người dùng trả lời>
```

## Nguyên tắc

- Viết tiếng Việt, ngắn gọn, mỗi tiêu chí chấp nhận phải kiểm tra được.
- Ghi đúng ý người dùng; phần do Claude suy luận thì đánh dấu `(đề xuất)`.
- Trạng thái mặc định của yêu cầu mới là `Nháp`; chỉ chuyển `Đã chốt` khi người dùng xác nhận.
- Skill này chỉ cập nhật tài liệu, không viết code.
