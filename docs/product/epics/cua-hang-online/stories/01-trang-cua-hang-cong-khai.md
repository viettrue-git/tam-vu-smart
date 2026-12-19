# Trang cửa hàng công khai

- Trạng thái: đã build (19/12/2026) — chờ chủ chạy migration 0006 và nghiệm thu trên app thật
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

>## Tiêu chí nghiệm thu

- [ ] Chưa đăng nhập mở được `/cua-hang`; các trang quản trị vẫn bắt đăng
      nhập. (Code đã mở riêng `/cua-hang` trong middleware; chờ kiểm tra
      trên app thật sau deploy + migration.)
- [ ] Chỉ sản phẩm đang bán và được bật hiển thị mới xuất hiện; giá khớp
      giá bán hiện tại; món hết hàng ghi rõ. (Hàm `public_catalog()` lọc
      `active and online_visible`; chờ dữ liệu thật.)
- [x] Không có giá nhập/dữ liệu nội bộ nào trong dữ liệu trả về cho khách
      (hàm chỉ chọn các cột an toàn, đã rà soát trong migration).
- [ ] Tìm kiếm không dấu và lọc danh mục hoạt động trên điện thoại.
      (Đã code; chờ kiểm tra trên app thật.)
- [x] Typecheck/lint/build đạt (19/12/2026, route `/cua-hang` build thành
      công). Kiểm tra app thật chờ chủ chạy `0006_online_catalog.sql`.

## Ghi chú khi làm

- Migration tách theo story: `0006_online_catalog.sql` cho story 1; bảng
  đơn hàng để story 2, tránh sửa migration đã chạy.
- Form sản phẩm có công tắc “Hiển thị trên cửa hàng online”; nếu chưa
  chạy migration 0006, lưu sản phẩm vẫn hoạt động (bỏ qua cột mới).
- Chi tiết sản phẩm ở trang khách tạm có nút gọi shop đặt hàng; giỏ hàng
  và hoàn tất đơn là story 2.
