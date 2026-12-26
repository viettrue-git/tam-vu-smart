# Chủ xoá được đơn online đã huỷ

- Trạng thái: đã duyệt (chủ dự án duyệt tối 26/12/2026)
- Ngày tạo: 2026-12-26
- Thuộc epic: độc lập

## Mục tiêu

Ở quản lý Đơn online, Chủ xoá hẳn được các đơn đã huỷ cho gọn danh
sách. Hiện tại chỉ có nút Huỷ, đơn huỷ rồi vẫn nằm trong danh sách.

Nguồn yêu cầu: chủ dự án nhắn ngày 26/12/2026: cho phép chủ cửa hàng
xoá đơn online, đơn huỷ được phép xoá.

## Trong phạm vi

- Đơn trạng thái **Đã huỷ** có thêm nút **Xoá đơn** trong trang
  Đơn online (chỉ Chủ thấy, trang này vốn chỉ Chủ vào được).
- Bấm Xoá hiện hộp xác nhận: xoá hẳn, không khôi phục được.
- Migration mới `0008_delete_online_order.sql`: hàm
  `delete_online_order(p_order_id)` trong database, chỉ Chủ gọi được
  và chỉ xoá khi đơn đang ở trạng thái `cancelled`; đơn ở trạng thái
  khác gọi hàm sẽ bị từ chối ngay trong database, không chỉ ẩn nút.
- Xoá đơn kéo theo xoá các dòng hàng của đơn đó
  (`online_order_items` đã có `on delete cascade`).

## Ngoài phạm vi

- Không xoá được đơn mới, đã xác nhận, đang giao hay đã hoàn thành;
  muốn xoá phải huỷ trước.
- Không xoá hàng loạt, không thùng rác/khôi phục.
- Nhân viên không thấy trang Đơn online như hiện tại.

## Quy tắc nghiệp vụ, tiền và tồn kho

- Xoá đơn đã huỷ không đụng tiền, tồn kho hay công nợ: đơn chưa xác
  nhận chưa từng trừ kho/ghi doanh thu; đơn đã xác nhận rồi huỷ đã
  được hoàn kho và huỷ đơn bán lúc bấm Huỷ.
- Nếu đơn từng được xác nhận, bản ghi đơn bán đã huỷ trong sổ bán
  hàng vẫn giữ nguyên để đối chiếu; chỉ mất bản ghi đơn online.
- Mã đơn đã xoá không dùng lại (mã sinh theo số thứ tự tăng dần).

## Việc của chủ dự án

- Chạy migration `0008_delete_online_order.sql` trong Supabase →
  SQL Editor (Muse gửi nội dung và hướng dẫn từng bước; không gửi
  mật khẩu/token trong chat). Nút Xoá chỉ hoạt động sau khi chạy xong;
  trước đó bấm sẽ báo lỗi.

## Tiêu chí nghiệm thu

- Đơn đã huỷ có nút Xoá đơn; bấm và xác nhận thì đơn biến mất khỏi
  danh sách, kể cả khi tải lại trang.
- Đơn chưa huỷ không có nút Xoá.
- `npm run typecheck`, `npm run lint`, `npm run build` đều xanh.
- Kiểm chứng trên bản thật bằng một đơn đã huỷ thật (không tạo đơn
  thử trong hệ thống thật nếu chưa có đường dọn dẹp; xoá chính là
  đường dọn dẹp của tính năng này, nhưng vẫn ưu tiên đơn huỷ sẵn có).
