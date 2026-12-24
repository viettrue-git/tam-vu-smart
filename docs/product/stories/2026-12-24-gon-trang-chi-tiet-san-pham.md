# Gọn trang chi tiết sản phẩm

- Trạng thái: đã build
- Ngày tạo: 2026-12-24
- Thuộc epic: độc lập

## Mục tiêu

Trang chi tiết sản phẩm trong app chỉ còn những gì cần khi bán: ảnh, tên,
mã, giá bán, tồn kho, lịch sử nhập/bán và nút Bán ngay.

## Trong phạm vi

- Bỏ khối Giá nhập / Lãi mỗi chiếc / Tỷ suất (trước chỉ Chủ thấy).
- Bỏ khối Thông số (thông số riêng, đơn vị, bảo hành, tồn tối thiểu).
- Trang không còn tải giá nhập (`product_costs`) vì không hiển thị nữa.

## Ngoài phạm vi

- Form thêm/sửa sản phẩm giữ nguyên: vẫn nhập giá nhập, thông số, bảo hành,
  tồn tối thiểu.
- Dữ liệu không đổi. Bảo hành vẫn in trên hóa đơn; thông số vẫn hiện trên
  trang cửa hàng online; lãi vẫn xem ở Báo cáo.

## Quy tắc nghiệp vụ và phân quyền

- Chủ và Nhân viên: cùng thấy trang đã rút gọn. Không đổi RLS.

## Dữ liệu và migration

- Không có.

## Tiêu chí nghiệm thu

- [ ] Trang chi tiết sản phẩm không còn hai khối trên, các phần còn lại hiển thị đúng
- [x] `npm run typecheck`, `npm run lint`, `npm run build` đạt
- [ ] App thật hiển thị đúng (kiểm tra chỉ đọc)

## Ghi chú khi làm và bài học

- Chủ dự án yêu cầu qua ảnh chụp màn hình, khoanh hai khối cần bỏ.
- Nhân viên không còn xem thông số sản phẩm trong app để tư vấn; nếu cần lại,
  có thể đưa thông số vào một mục thu gọn thay vì khối luôn mở.
