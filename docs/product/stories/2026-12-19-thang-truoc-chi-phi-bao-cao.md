# Thêm bộ lọc “Tháng trước” cho Chi phí và Báo cáo

- Trạng thái: chờ duyệt
- Ngày tạo: 2026-12-19
- Thuộc epic: độc lập (việc nhỏ theo BMad rút gọn)

## Mục tiêu

Chủ cửa hàng xem và xuất Excel trọn tháng liền trước ở cả màn hình Chi phí
và Báo cáo, kể cả sau khi đã sang tháng mới. Hiện nay hai màn hình chỉ lọc
Hôm nay / 7 ngày / 30 ngày / Tháng này, nên sang tháng 1/2027 sẽ không còn
cách xem trọn tháng 12/2026; “30 ngày” chỉ là cửa sổ trượt.

## Trong phạm vi

- Thêm nút lọc “Tháng trước” vào màn hình Chi phí (`/chi-phi`) và Báo cáo
  (`/bao-cao`).
- Khoảng ngày lấy trọn tháng dương lịch liền trước (ví dụ đang ở tháng
  1/2027 thì xem 01/12–31/12/2026).
- Dùng chung khoảng ngày đó cho: danh sách chi phí, tổng chi, tổng theo
  danh mục và hình thức thanh toán, xuất Excel, chi phí vận hành và lãi
  sau chi phí trong Báo cáo.
- Thu nhỏ chữ nút lọc một chút nếu cần để năm nút không vỡ hàng trên điện
  thoại.

## Ngoài phạm vi

- Chọn tháng tùy ý hoặc khoảng ngày tùy chọn.
- Thay đổi dữ liệu, cấu trúc bảng hay chạy SQL mới trên Supabase.
- Thay đổi cách tính lãi gộp/lãi sau chi phí.

## Quy tắc nghiệp vụ và phân quyền

- Chủ: xem được như các bộ lọc hiện tại.
- Nhân viên: không thay đổi quyền; Chi phí và Báo cáo vẫn là phần của Chủ.
- Lãi sau chi phí vẫn là lãi gộp trừ chi phí vận hành trong cùng khoảng
  ngày; tiền nhập hàng không bị trừ trùng.

## Dữ liệu và migration

- Không có. Cả hai màn hình đã truy vấn theo khoảng từ–đến ngày.

## Tiêu chí nghiệm thu

- [ ] Chi phí có nút “Tháng trước”, hiển thị đúng các khoản chi của trọn
      tháng liền trước và tổng khớp danh sách.
- [ ] Xuất Excel ở bộ lọc “Tháng trước” chứa đúng các khoản của tháng đó.
- [ ] Báo cáo ở bộ lọc “Tháng trước” hiển thị chi phí vận hành và lãi sau
      chi phí của trọn tháng liền trước.
- [ ] Bốn bộ lọc cũ (Hôm nay / 7 ngày / 30 ngày / Tháng này) hoạt động
      như trước.
- [ ] Hàng nút lọc không vỡ trên màn hình điện thoại.
- [ ] `npm run typecheck`, `npm run lint`, `npm run build` đạt.
- [ ] App thật hiển thị đúng khi kiểm tra chỉ đọc bằng tài khoản Chủ.

## Ghi chú khi làm và bài học

- Story mẫu đầu tiên theo BMad rút gọn, viết từ đề xuất ngày 19/12/2026.
  Chưa code; chờ chủ dự án duyệt.
