# Giỏ hàng và hoàn tất đơn cho khách vãng lai

- Trạng thái: đã build (20/12/2026) — chờ chủ chạy migration 0007 và nghiệm thu trên app thật
- Ngày tạo: 2026-12-19
- Thuộc epic: cua-hang-online

## Mục tiêu

Khách thêm sản phẩm vào giỏ, sửa số lượng, điền họ tên/số điện thoại/địa
chỉ/ghi chú và hoàn tất đơn; hệ thống lưu phiếu đặt hàng với mã đơn và
tổng tiền do máy chủ tính.

## Trong phạm vi

- Giỏ hàng giữ lại trên cùng điện thoại khi đóng/mở lại trang.
- Migration bảng `online_orders`, `online_order_items` và hàm
  `create_online_order` kiểm tra đầu vào, giá, tồn kho, chống gửi trùng
  và chống spam cơ bản.
- Màn hình cảm ơn kèm mã đơn, tổng tiền, số điện thoại của shop.

## Ngoài phạm vi

- Trừ tồn kho/ghi doanh thu (chỉ khi chủ xác nhận ở story 03).
- Thanh toán online tự động.

## Tiêu chí nghiệm thu

- [ ] Đặt được đơn trọn vẹn trên điện thoại không cần tài khoản.
- [ ] Sửa giá/tổng tiền từ trình duyệt không làm sai tổng đơn lưu trong
      hệ thống; số lượng vượt tồn kho bị chặn với thông báo rõ ràng.
- [ ] Bấm gửi hai lần chỉ tạo một đơn; số điện thoại sai định dạng bị
      nhắc sửa.
- [ ] Đơn lưu đúng tên món/đơn giá tại thời điểm đặt.
- [ ] Typecheck/lint/build đạt.

## Triển khai 20/12/2026

- Trang `/cua-hang`: nút Thêm vào giỏ + tăng/bớt số lượng ngay trên thẻ
  sản phẩm và trong chi tiết, thanh giỏ hàng cố định (số món + tổng tiền),
  giỏ giữ lại trên cùng điện thoại, màn hình giỏ hàng sửa số lượng/xoá món,
  form họ tên/số điện thoại/địa chỉ/ghi chú, chọn trả khi nhận hàng hoặc
  chuyển khoản, nút Hoàn tất đơn hàng và màn hình Đặt hàng thành công kèm
  mã đơn TVxxxxxx.
- Migration `0007_online_orders.sql`: bảng `online_orders` +
  `online_order_items`, hàm `create_online_order` tính giá/tổng tiền phía
  máy chủ, kiểm tra tồn kho, số điện thoại, giới hạn món/số lượng, trường
  bẫy bot, chống gửi trùng bằng khóa idempotency và chống spam 5 đơn/giờ
  cho một số điện thoại. Đặt đơn chưa trừ kho, chưa ghi doanh thu.
- Typecheck/lint/build đạt. Chưa kiểm chứng trên app thật: cần chủ chạy
  0007 trên Supabase rồi đặt thử một đơn như khách.
