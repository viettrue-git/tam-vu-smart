# Cửa hàng online cho khách vãng lai

- Trạng thái: chờ duyệt
- Ngày tạo: 2026-12-19
- Phân loại BMad rút gọn: tính năng lớn (mở dữ liệu ra công khai, đơn hàng
  từ khách không đăng nhập, thông báo ngoài app) → có PRD, kiến trúc và
  nhiều story; chủ dự án duyệt thiết kế trước khi code.

## Vấn đề và mục tiêu

Hiện nay chỉ Chủ/Nhân viên đăng nhập mới xem được sản phẩm trong app.
Khách ở xa muốn mua phải nhắn tin hỏi từng món, chủ cửa hàng tra giá/tồn
kho và lên đơn thủ công.

Xong epic này, khách vãng lai mở một đường link công khai (gửi qua
Zalo/Facebook hoặc mã QR tại quầy), tự tìm/xem sản phẩm, thêm vào giỏ,
điền thông tin nhận hàng và bấm hoàn tất đơn. Phiếu đặt hàng được gửi
thông báo cho chủ cửa hàng (Telegram và/hoặc trong app); chủ gọi xác nhận,
lên đơn và giao hàng cho khách.

## Trong phạm vi

- Trang cửa hàng công khai, không cần đăng nhập: danh sách sản phẩm có
  ảnh, giá bán, tìm kiếm không dấu, lọc theo danh mục, xem chi tiết
  (thông số, bảo hành, tình trạng còn/hết hàng).
- Giỏ hàng trên điện thoại: thêm/bớt số lượng, xoá món, tổng tiền hàng.
- Hoàn tất đơn kiểu khách vãng lai: họ tên, số điện thoại, địa chỉ nhận
  hàng, ghi chú; nhận mã đơn để đối chiếu khi shop gọi lại.
- Màn hình “Đơn online” cho Chủ: danh sách đơn mới, chi tiết đơn, gọi
  khách, xác nhận đơn, chuyển trạng thái giao hàng/hoàn thành/huỷ.
- Thông báo đơn mới cho chủ cửa hàng (kênh chốt ở phần quyết định).
- Chủ bật/tắt việc hiển thị từng sản phẩm trên cửa hàng online.

## Ngoài phạm vi (bản đầu)

- Tài khoản khách hàng, đăng nhập, lịch sử mua của khách.
- Thanh toán online tự động (cổng thanh toán, xác nhận chuyển khoản tự
  động). Khách trả khi nhận hàng hoặc chuyển khoản theo hướng dẫn của shop
  sau khi xác nhận đơn.
- Tính phí giao hàng theo khoảng cách/đơn vị vận chuyển; khuyến mãi, mã
  giảm giá, đánh giá sản phẩm.
- Đồng bộ sàn thương mại điện tử.

## Yêu cầu

1. Khách không đăng nhập vẫn xem được đúng các sản phẩm chủ cho hiển thị,
   với giá bán hiện tại; không bao giờ thấy giá nhập, tồn kho chi tiết
   nội bộ, nhà cung cấp hay dữ liệu bán hàng.
2. Giá và tổng tiền của đơn do hệ thống tính từ dữ liệu sản phẩm tại thời
   điểm đặt, không tin số tiền gửi từ trình duyệt của khách.
3. Đơn đặt thành công phải lưu được kể cả khi gửi thông báo thất bại;
   thông báo lỗi không làm mất đơn.
4. Tồn kho và doanh thu chỉ ghi nhận khi chủ xác nhận đơn (đề xuất; chờ
   chốt ở phần quyết định), để đơn ảo/đơn khách đổi ý không làm sai kho
   và báo cáo.
5. Chống spam cơ bản: kiểm tra số điện thoại, giới hạn số món/số lượng,
   chống gửi trùng khi bấm hai lần, trường bẫy bot.
6. Giao diện khách hàng thân thiện, đẹp, ưu tiên điện thoại; thao tác mua
   tối đa vài chạm từ danh sách đến hoàn tất đơn.

## Màn hình và luồng chính

- Khách: `/cua-hang` (danh sách + tìm kiếm + danh mục) → chi tiết sản phẩm
  → giỏ hàng → thông tin nhận hàng → hoàn tất → màn hình cảm ơn kèm mã
  đơn và số điện thoại của shop.
- Chủ: mục “Đơn online” trong app (kèm số đơn mới chưa xem) → chi tiết
  đơn → gọi khách → Xác nhận (trừ tồn kho, tạo đơn bán) → Đang giao →
  Hoàn thành; hoặc Huỷ kèm lý do.

## Dữ liệu, phân quyền và migration

- Migration mới `0006_online_store.sql` (chủ dự án chạy trên Supabase):
  cột hiển thị online cho sản phẩm, bảng đơn online và dòng hàng, hàm
  công khai chỉ trả dữ liệu an toàn cho khách, hàm tạo đơn cho khách vãng
  lai, hàm xác nhận đơn cho Chủ.
- Khách vãng lai (anon) chỉ gọi được hai hàm công khai trên; không đọc
  trực tiếp bảng sản phẩm/đơn hàng.
- Chủ xem và xử lý mọi đơn online; Nhân viên không xem thông tin khách
  đặt online trong bản đầu (chờ chốt nếu muốn nhân viên hỗ trợ giao).
- Chi tiết thiết kế: xem `architecture.md`; yêu cầu đầy đủ: `prd.md`.

## Stories theo thứ tự

1. `stories/01-trang-cua-hang-cong-khai.md` — trang sản phẩm công khai,
   tìm kiếm/danh mục/chi tiết, công tắc hiển thị online.
2. `stories/02-gio-hang-va-dat-hang.md` — giỏ hàng, hoàn tất đơn khách
   vãng lai, lưu đơn an toàn, chống spam/gửi trùng.
3. `stories/03-don-online-cho-chu.md` — hộp thư đơn cho Chủ, xác nhận đơn
   trừ tồn kho và tạo đơn bán, trạng thái giao hàng.
4. `stories/04-thong-bao-don-moi.md` — thông báo Telegram và/hoặc huy
   hiệu đơn mới trong app.
5. `stories/05-chia-se-va-hoan-thien.md` — mã QR/link chia sẻ, ảnh xem
   trước khi gửi Zalo/Facebook, rà soát trải nghiệm và bảo mật.

## Rủi ro và điểm cần chủ dự án chốt

1. **Kênh thông báo:** Telegram + huy hiệu trong app (khuyến nghị), hay chỉ
   trong app? Telegram cần tạo bot và đặt khóa bí mật trên Vercel.
2. **Thời điểm trừ tồn kho:** khi chủ xác nhận đơn (khuyến nghị) hay ngay
   khi khách đặt?
3. **Phí giao hàng:** shop báo khi gọi xác nhận (khuyến nghị bản đầu), cố
   định một mức, hay miễn phí?
4. **Thanh toán:** trả khi nhận hàng + chuyển khoản sau khi shop xác nhận
   (khuyến nghị), hay chỉ trả khi nhận hàng?
5. **Sản phẩm hiển thị:** mọi sản phẩm đang bán đều hiện, chủ tắt từng món
   khi cần (khuyến nghị), hay chủ bật từng món mới hiện?
6. Nhân viên có được xem/xử lý đơn online không?

## Nghiệm thu epic

- [ ] Toàn bộ story đã nghiệm thu
- [ ] Khách vãng lai đặt được một đơn thật từ điện thoại, chủ nhận được
      thông báo, xác nhận và giao hàng trọn vòng
- [ ] Kiểm tra khách không truy cập được giá nhập/dữ liệu nội bộ
- [ ] Đối chiếu tồn kho và báo cáo sau khi xác nhận/huỷ đơn
