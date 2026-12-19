# Thông báo đơn mới cho chủ cửa hàng

- Trạng thái: chờ duyệt
- Ngày tạo: 2026-12-19
- Thuộc epic: cua-hang-online

## Mục tiêu

Ngay khi khách hoàn tất đơn, chủ cửa hàng nhận được phiếu đặt hàng qua
kênh đã chốt (đề xuất: Telegram, kèm huy hiệu đơn mới trong app) để gọi
xác nhận và giao hàng kịp thời.

## Trong phạm vi

- Gửi thông báo từ máy chủ sau khi đơn đã lưu; ghi lại kết quả gửi vào
  đơn; lỗi gửi không làm mất đơn.
- Nội dung: mã đơn, họ tên, số điện thoại, địa chỉ, ghi chú, các món kèm
  số lượng/đơn giá, tổng tiền, link mở đơn trong app.
- Hướng dẫn chủ tạo bot Telegram và đặt khóa bí mật trên Vercel (không
  gửi khóa qua chat, không đưa vào repo) nếu chốt kênh Telegram.

## Ngoài phạm vi

- Thông báo cho khách hàng; nhắn tin hai chiều qua bot.

## Tiêu chí nghiệm thu

- [ ] Đặt thử một đơn, thông báo đến đúng máy chủ cửa hàng trong ít phút
      với đủ thông tin để gọi khách và soạn hàng.
- [ ] Tắt/làm sai cấu hình thông báo: đơn vẫn lưu và vẫn thấy trong app.
- [ ] Khóa bí mật không xuất hiện trong code, repo hay phía trình duyệt
      khách hàng.
- [ ] Typecheck/lint/build đạt.
