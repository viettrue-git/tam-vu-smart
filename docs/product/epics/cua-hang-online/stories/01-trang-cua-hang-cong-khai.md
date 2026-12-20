# Trang cửa hàng công khai

- Trạng thái: đã build và kiểm chứng trên app thật (19/12/2026) — chờ chủ nghiệm thu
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

- [x] Chưa đăng nhập mở được `/cua-hang`; `/tra-cuu` và `/chi-phi` vẫn
      chuyển về `/login` (kiểm tra trên app thật 19/12/2026 sau khi chủ
      chạy migration 0006 và Vercel deploy).
- [x] Sản phẩm đang bán hiển thị với giá bán hiện tại và tình trạng còn
      hàng (app thật hiện 2 sản phẩm). Nhãn “Hết hàng” chưa kiểm chứng
      được vì chưa có sản phẩm hết hàng đang hiển thị.
- [x] Không có giá nhập/dữ liệu nội bộ nào trong dữ liệu trả về cho khách
      (hàm chỉ chọn các cột an toàn, đã rà soát trong migration).
- [x] Tìm kiếm không dấu (“quat may” ra “Quạt Máy 1m2”) và lọc danh mục
      hoạt động trên app thật; chi tiết sản phẩm hiện thông số/bảo hành.
- [x] Typecheck/lint/build đạt (19/12/2026, route `/cua-hang` build thành
      công).

## Ghi chú khi làm

- Migration tách theo story: `0006_online_catalog.sql` cho story 1; bảng
  đơn hàng để story 2, tránh sửa migration đã chạy.
- Form sản phẩm có công tắc “Hiển thị trên cửa hàng online”; nếu chưa
  chạy migration 0006, lưu sản phẩm vẫn hoạt động (bỏ qua cột mới).
- Chi tiết sản phẩm ở trang khách tạm có nút gọi shop đặt hàng; giỏ hàng
  và hoàn tất đơn là story 2.

- Kiểm tra app thật 19/12/2026: trang hiện 2 sản phẩm (Quạt Máy 1m2 —
  1.120.000đ, chưa có ảnh thật; Giỏ quà bánh kẹo tết 01 — 220.000đ, có
  ảnh), danh mục Quạt/Khác, địa chỉ và số điện thoại shop ở đầu trang.
  Số điện thoại đang hiển thị có 11 chữ số, chủ nên rà lại trong cài đặt
  hóa đơn. Phiên đăng nhập Chủ trong trình duyệt kiểm tra đã được đăng
  xuất để kiểm tra như khách; đăng nhập lại bằng thông tin đã lưu an toàn
  khi cần.
