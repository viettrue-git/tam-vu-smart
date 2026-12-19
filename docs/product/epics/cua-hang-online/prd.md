# PRD — Cửa hàng online cho khách vãng lai

- Trạng thái: đã duyệt (19/12/2026)
- Ngày tạo: 2026-12-19

## Người dùng và nhu cầu

- **Khách vãng lai ở xa:** muốn xem hàng và giá như ở quầy, chọn món và
  đặt hàng nhanh trên điện thoại, không phải tạo tài khoản, không phải
  nhắn tin hỏi từng sản phẩm.
- **Chủ cửa hàng:** muốn nhận phiếu đặt hàng rõ ràng (món, số lượng, tổng
  tiền, tên/số điện thoại/địa chỉ khách) ngay khi khách đặt, gọi xác nhận
  rồi giao hàng; không muốn đơn ảo làm sai tồn kho/báo cáo.

## Luồng khách hàng

1. Mở link cửa hàng (Zalo/Facebook/QR). Thấy tên shop, ô tìm kiếm, danh
   mục, lưới sản phẩm có ảnh và giá; món hết hàng ghi rõ “Hết hàng”.
2. Chạm sản phẩm để xem ảnh lớn, thông số, bảo hành, đơn vị tính; chọn số
   lượng và thêm vào giỏ. Có thể thêm nhanh ngay từ lưới.
3. Mở giỏ: sửa số lượng, xoá món, xem tổng tiền hàng. Giỏ được giữ lại
   nếu khách lỡ đóng trang rồi mở lại trên cùng điện thoại.
4. Bấm “Hoàn tất đơn hàng”, điền họ tên, số điện thoại, địa chỉ nhận
   hàng, ghi chú (nếu có). Xem lại tóm tắt đơn trước khi gửi.
5. Gửi xong thấy màn hình cảm ơn: mã đơn, tổng tiền hàng, lưu ý shop sẽ
   gọi xác nhận và báo phí giao hàng (nếu áp dụng), số điện thoại của
   shop để khách gọi khi cần.

## Luồng chủ cửa hàng

1. Nhận thông báo đơn mới (kênh chốt trong epic) kèm mã đơn, khách, số
   điện thoại, các món và tổng tiền.
2. Mở “Đơn online” trong app, xem chi tiết, bấm gọi khách.
3. Xác nhận đơn: hệ thống kiểm tra lại tồn kho, trừ kho, tạo đơn bán để
   doanh thu/lãi và phiếu in đi theo luồng hiện có.
4. Chuyển trạng thái: Mới → Đã xác nhận → Đang giao → Hoàn thành. Huỷ
   được ở các bước trước khi giao; huỷ sau xác nhận phải hoàn tồn kho và
   huỷ đơn bán tương ứng.
5. Bật/tắt hiển thị online cho từng sản phẩm ngay trong màn hình sản
   phẩm hiện tại.

## Quy tắc nghiệp vụ

- Giá trên trang khách là giá bán hiện tại; đơn lưu lại tên món và đơn
  giá tại thời điểm đặt để đối chiếu kể cả khi sau này đổi giá.
- Tổng tiền đơn = tổng (số lượng × đơn giá). Phí giao hàng xử lý theo
  quyết định trong epic, không tự cộng vào tổng khi chưa chốt.
- Số lượng đặt không vượt tồn kho hiện có tại thời điểm đặt và được kiểm
  tra lại khi chủ xác nhận (hàng có thể đã bán tại quầy trong lúc chờ).
- Một lần bấm gửi chỉ tạo một đơn, kể cả khi mạng chậm khách bấm lại.
- Đơn chưa xác nhận không tính vào doanh thu, lãi hay tồn kho.
- Thông tin khách (tên, điện thoại, địa chỉ) chỉ Chủ xem được trong bản
  đầu; không hiển thị công khai ở bất kỳ trang nào.

## Trải nghiệm và giao diện

- Ưu tiên điện thoại, tải nhanh, chữ lớn dễ đọc, nút bấm to.
- Ảnh sản phẩm rõ, giá nổi bật, nút thêm vào giỏ luôn dễ chạm; thanh giỏ
  hàng cố định dưới màn hình khi đã có món.
- Tìm kiếm không dấu (gõ “noi com” ra “Nồi cơm”), lọc danh mục bằng chip
  cuộn ngang.
- Màu sắc và tên shop lấy từ thông tin cửa hàng hiện có để khách nhận ra
  đúng shop; trang khách tách hẳn khỏi giao diện quản trị.

## Chỉ số thành công ban đầu

- Khách đặt được đơn trọn vẹn không cần chủ hướng dẫn.
- Chủ nhận thông báo đủ nhanh để gọi lại trong ít phút.
- Không có đơn nào làm sai tồn kho/báo cáo; không lộ giá nhập.
