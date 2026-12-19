# Kiến trúc — Cửa hàng online cho khách vãng lai

- Trạng thái: đã duyệt (19/12/2026)
- Ngày tạo: 2026-12-19

## Hiện trạng liên quan (đã đọc code)

- `products` có: mã, tên, thương hiệu, danh mục, đơn vị, giá bán, tồn kho,
  tồn tối thiểu, bảo hành, thông số (jsonb), ảnh, đang bán/ngừng bán.
  Chưa có mô tả dài và chưa có cờ hiển thị online.
- Giá nhập nằm riêng ở `product_costs`, chỉ Chủ đọc được — giữ nguyên,
  không bao giờ đưa vào dữ liệu công khai.
- RLS hiện tại: sản phẩm/danh mục chỉ thành viên đã đăng nhập xem được;
  khách vãng lai (anon) không đọc được bảng nào.
- `sales.source` hiện chỉ nhận `counter`/`daybook`; `create_sale` trừ tồn
  kho, chụp giá nhập vào dòng hàng và tính tổng trong một giao dịch.
- `store_settings` đã có tên shop, địa chỉ, điện thoại, thông tin ngân
  hàng cho VietQR. Ảnh sản phẩm nằm ở bucket công khai `product-images`.
- Middleware hiện bắt đăng nhập mọi trang trừ `/login`; trang cửa hàng
  công khai phải được mở riêng, không nới lỏng các trang quản trị.

## Thiết kế đề xuất

### Đường dẫn

- `/cua-hang` — trang khách công khai (danh sách, chi tiết, giỏ, hoàn tất
  đơn trong một luồng ưu tiên điện thoại).
- `/don-online` — hộp thư đơn cho Chủ trong khu vực quản trị.
- Middleware chỉ cho qua `/cua-hang` (và tài nguyên tĩnh) khi chưa đăng
  nhập; mọi trang còn lại giữ nguyên yêu cầu đăng nhập.

### Dữ liệu (migration theo story: `0006_online_catalog.sql`, rồi đơn hàng ở story 2–3)

- `products.online_visible boolean not null default true` — chủ tắt món
  không muốn bán online (đã chốt: mặc định hiện).
- `online_orders`: mã đơn hiển thị, họ tên, số điện thoại, địa chỉ, ghi
  chú, tổng tiền hàng, phí giao hàng (để trống/0 ở bản đầu), trạng thái
  (`new`, `confirmed`, `shipping`, `done`, `cancelled`), lý do huỷ,
  `sale_id` liên kết đơn bán sau khi xác nhận, khóa chống gửi trùng
  (idempotency key, unique), thời điểm tạo/cập nhật, thời điểm đã thông
  báo.
- `online_order_items`: đơn, sản phẩm, tên món và đơn vị chụp tại thời
  điểm đặt, số lượng, đơn giá chụp tại thời điểm đặt.
- `sales.source` mở thêm giá trị `online`.
- RLS: bảng đơn online chỉ Chủ đọc/sửa; anon không có quyền trực tiếp.

### Hàm công khai (security definer, kiểm tra chặt đầu vào)

- `public_catalog()`: chỉ trả sản phẩm `active` và `online_visible`, gồm
  id, tên, thương hiệu, danh mục, đơn vị, giá bán, bảo hành, thông số,
  ảnh và tình trạng còn/hết hàng kèm số lượng tối đa đặt được. Không trả
  giá nhập, tồn tối thiểu, mã nội bộ hay nhà cung cấp. Kèm thông tin shop
  tối thiểu: tên, điện thoại, địa chỉ.
- `create_online_order(...)`: nhận danh sách (product_id, qty), thông tin
  khách và idempotency key. Tự tra giá bán từ `products`, kiểm tra sản
  phẩm đang hiển thị, số lượng hợp lệ và không vượt tồn kho, kiểm tra
  định dạng số điện thoại, giới hạn số dòng/tổng số lượng, tính tổng ở
  phía máy chủ, lưu đơn trạng thái `new`. Gửi lại cùng idempotency key
  trả về đơn cũ thay vì tạo đơn mới.
- `confirm_online_order(order_id)` (chỉ Chủ): khóa đơn và các dòng sản
  phẩm, kiểm tra lại tồn kho, tạo đơn bán `source='online'` theo đúng cơ
  chế `create_sale` (trừ kho, chụp giá nhập), gắn `sale_id`, chuyển
  trạng thái `confirmed`. Huỷ đơn đã xác nhận dùng lại cơ chế hoàn kho
  của `cancel_sale` rồi chuyển `cancelled`.

### Thông báo

- Sau khi tạo đơn, máy chủ (route handler) gửi thông báo và ghi lại kết
  quả; gửi lỗi không rollback đơn, chủ vẫn thấy đơn trong app.
- Telegram (nếu chốt): bot riêng của shop, khóa bot và mã chat đặt trong
  biến môi trường trên Vercel do chủ tự nhập, không gửi qua chat, không
  nằm trong code/repo. Nội dung tin: mã đơn, khách, điện thoại, địa chỉ,
  các món, tổng tiền, link mở đơn trong app.
- Trong app: huy hiệu số đơn `new` trên mục “Đơn online” để chủ mở app là
  thấy, kể cả khi thông báo ngoài app bị lỡ.

### Chống spam và lạm dụng

- Trường bẫy bot ẩn, giới hạn độ dài thông tin khách, giới hạn số món và
  số lượng mỗi món, kiểm tra số điện thoại Việt Nam.
- Idempotency key chống đơn trùng do bấm hai lần/mạng chậm.
- Nếu sau này bị spam thật: thêm xác minh (ví dụ Cloudflare Turnstile)
  hoặc giới hạn tần suất theo số điện thoại/IP ở tầng máy chủ. Bản đầu
  chưa bắt khách xác minh để giữ luồng mua đơn giản.
- Vì tồn kho chỉ trừ khi chủ xác nhận, đơn ảo không khóa hàng của khách
  thật và không làm sai báo cáo.

### Kiểm chứng

- Kiểm tra bằng tài khoản khách vãng lai: chỉ thấy dữ liệu công khai,
  không gọi được dữ liệu nội bộ; sửa giá trong yêu cầu gửi lên không đổi
  được tổng tiền.
- Đặt thử một đơn, xác nhận, giao, hoàn thành; đối chiếu tồn kho, đơn
  bán, báo cáo. Huỷ ở từng trạng thái và đối chiếu hoàn kho.
- Kiểm tra thông báo đến nơi và trường hợp thông báo lỗi đơn vẫn còn.
