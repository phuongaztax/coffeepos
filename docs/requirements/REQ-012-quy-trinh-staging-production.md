# REQ-012: Quy trình nhánh và môi trường Staging → Production

- **Trạng thái:** Đang làm
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-06
- **Cập nhật:** 2026-12-06
- **Liên quan:** BH-4 (CI bảo vệ main), QP-4 (preview và duyệt production), QP-5 (rollback)

## Mô tả
Chủ dự án đưa ghi chú quy trình:
- Máy dev dùng DB local, tách khỏi production.
- Xong tính năng thì deploy lại bằng CI/CD.
- **Nhớ kiểm tra DB khi deploy có đúng của production hay chưa.**
- Mỗi tính năng một nhánh, merge vào nhánh chính để deploy.
- Production ← Staging (← Beta).

Chủ dự án đồng ý phương án **Staging → Production** (bỏ Beta vì VPS 1GB RAM, quy mô 1 quán), staging chạy **cổng 8089**.

## Người dùng / vai trò
- Kỹ thuật (Claude): làm tính năng trên nhánh riêng, mở PR.
- Chủ quán: xem thử trên staging, **tự bấm merge** để lên production.

## Tiêu chí chấp nhận
- [ ] Máy dev có Postgres local riêng (Docker) kèm dữ liệu mẫu; `npm run dev` không còn dùng DB thật.
- [ ] Nhánh `staging`: push/merge → CI test → deploy `http://coffeepos.soft-az.online:8089`, DB `coffeepos_staging` (bản sao dữ liệu thật).
- [ ] Nhánh `main`: như cũ, deploy production cổng 8088, DB `coffeepos`.
- [ ] `main` và `staging` được bảo vệ: chỉ merge qua PR có CI `test` xanh, không push thẳng (kể cả admin).
- [ ] Migration tự chạy khi deploy, mỗi file một lần (bảng `schema_migrations`); không chạy tay nữa.
- [ ] Trước khi migrate và trong health check: tên DB thật phải bằng `EXPECTED_DB` của môi trường; sai → deploy dừng, giữ bản cũ.
- [ ] `/api/health` báo tên DB, môi trường, migration còn thiếu; thiếu migration hoặc sai DB → 503 → tự rollback.
- [ ] Rollback chọn được môi trường (staging / production).

## Quy tắc nghiệp vụ
- Luồng: `feature/<mã>` → PR vào `staging` → kiểm tra trên 8089 → PR `staging` → `main` (chủ quán merge). (đề xuất)
- Migration chỉ thêm (không xóa cột/bảng) để rollback image cũ vẫn chạy được trên DB đã migrate. (đề xuất)
- Staging dùng `PAYMENT_DEMO=true`, khóa webhook riêng, không nối SePay. (đề xuất)
- Staging làm mới dữ liệu từ production khi cần bằng lệnh trên VPS (ghi trong `docs/trien-khai.md`). (đề xuất)

## Ngoài phạm vi
- Môi trường Beta.
- Tên miền riêng cho staging (dùng cổng 8089).
- Tự xóa dữ liệu cá nhân trong bản sao staging.

## Câu hỏi mở
- Có cần thêm người duyệt bắt buộc trước khi merge vào `main` không? Hiện: chỉ cần CI xanh, chủ quán bấm merge.
