# Trang cửa hàng công khai

- Trạng thái: chờ duyệt
- Ngày tạo: 2026-12-19
- Thuộc epic: cua-hang-online

## Mục tiêu

Khách vãng lai mở `/cua-hang` không cần đăng nhập, xem/tìm được sản phẩm
chủ cho hiển thị với ảnh, giá bán, thông số, bảo hành và tình trạng
còn/hết hàng, giao diện đẹp và dễ dùng trên điện thoại.

## Trong phạm vi

- Migration phần hiển thị: cột `online_visible`, hàm `public_catalog()`
  chỉ trả dữ liệu an toàn; công tắc bật/tắt hiển thị online trong màn
  hình sản phẩm của Chủ.
- Middleware mở riêng `/cua-hang` cho khách chưa đăng nhập.
- Danh sách lưới sản phẩm, tìm kiếm không dấu, lọc danh mục, chi tiết sản
  phẩm.

## Ngoài phạm vi

- Giỏ hàng và đặt hàng (story 02).

## Tiêu chí nghiệm thu

- [ ] Chưa đăng nhập mở được `/cua-hang`; các trang quản trị vẫn bắt đăng
      nhập.
- [ ] Chỉ sản phẩm đang bán và được bật hiển thị mới xuất hiện; giá khớp
      giá bán hiện tại; món hết hàng ghi rõ.
- [ ] Không có giá nhập/dữ liệu nội bộ nào trong dữ liệu trả về cho khách.
- [ ] Tìm kiếm không dấu và lọc danh mục hoạt động trên điện thoại.
- [ ] Typecheck/lint/build đạt; kiểm tra app thật chỉ đọc.
