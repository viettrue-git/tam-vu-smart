# Giỏ hàng và hoàn tất đơn cho khách vãng lai

- Trạng thái: chờ duyệt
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
