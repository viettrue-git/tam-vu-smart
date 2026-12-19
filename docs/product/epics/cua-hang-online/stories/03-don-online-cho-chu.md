# Hộp thư đơn online và xác nhận đơn cho Chủ

- Trạng thái: chờ duyệt
- Ngày tạo: 2026-12-19
- Thuộc epic: cua-hang-online

## Mục tiêu

Chủ xem mọi đơn khách đặt trong mục “Đơn online”, gọi khách, xác nhận để
trừ tồn kho và tạo đơn bán, rồi theo dõi giao hàng đến khi hoàn thành
hoặc huỷ.

## Trong phạm vi

- Danh sách đơn theo trạng thái, chi tiết đơn, nút gọi khách, huy hiệu số
  đơn mới.
- Hàm `confirm_online_order` chỉ Chủ: kiểm tra lại tồn kho, trừ kho, tạo
  đơn bán `source='online'`, gắn liên kết hai chiều.
- Chuyển trạng thái Đang giao/Hoàn thành; huỷ đơn kèm hoàn kho nếu đã xác
  nhận; mở phiếu bán/in hóa đơn từ đơn đã xác nhận.

## Ngoài phạm vi

- Nhân viên xử lý đơn (chờ chốt trong epic).

## Tiêu chí nghiệm thu

- [ ] Chỉ Chủ xem được thông tin khách và xử lý đơn.
- [ ] Xác nhận đơn trừ đúng tồn kho, doanh thu/lãi vào báo cáo như đơn
      bán tại quầy; xác nhận hai lần không trừ kho hai lần.
- [ ] Hết hàng khi xác nhận thì báo rõ món thiếu, đơn giữ nguyên trạng
      thái để chủ xử lý với khách.
- [ ] Huỷ sau xác nhận hoàn đúng tồn kho và huỷ đơn bán tương ứng.
- [ ] Typecheck/lint/build đạt; kiểm tra app thật theo phạm vi được duyệt.
