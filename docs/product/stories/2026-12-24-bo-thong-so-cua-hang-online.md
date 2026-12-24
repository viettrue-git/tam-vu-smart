# Bỏ khối Thông số ở chi tiết sản phẩm cửa hàng online

- Trạng thái: đã build (chủ dự án duyệt tối 24/12/2026; chờ nghiệm thu)
- Ngày tạo: 2026-12-24
- Thuộc epic: độc lập

## Mục tiêu

Khách xem chi tiết sản phẩm ở cửa hàng online (`/cua-hang`) không còn
thấy khối "Thông số" (Đơn vị, Bảo hành và các thông số nhập kèm sản
phẩm) nữa; màn hình gọn hơn, tập trung vào ảnh, giá và nút mua.

Nguồn yêu cầu: chủ dự án gửi ảnh chụp màn hình chi tiết "Nước giặt
Booster" tối 24/12/2026 và dặn bỏ thông tin thông số ở màn khách online.

## Trong phạm vi

- Xoá khối "Thông số" trong popup chi tiết sản phẩm của
  `src/app/cua-hang/page.tsx`.
- Giữ nguyên: ảnh, thương hiệu/danh mục, tên, giá kèm đơn vị
  ("75.000đ / chiếc"), trạng thái còn/hết hàng, chọn số lượng, nút
  Mua hàng, nút Gọi shop tư vấn.

## Ngoài phạm vi

- Không đổi màn hình nội bộ (Tra cứu, chi tiết/sửa sản phẩm trong app):
  Chủ và Nhân viên vẫn xem/sửa thông số như cũ.
- Không xoá dữ liệu thông số/bảo hành trong database; chỉ ẩn ở phía
  khách. Sau này muốn hiện lại chỉ cần sửa giao diện.
- Không đổi dữ liệu tiền, tồn kho, công nợ. Không migration.

## Quy tắc nghiệp vụ và phân quyền

- Khách online: không thấy khối Thông số.
- Chủ/Nhân viên trong app: không thay đổi gì.

## Tiêu chí nghiệm thu

- Mở `/cua-hang`, bấm vào một sản phẩm: không còn khối Thông số;
  giá, còn hàng, nút mua và gọi shop vẫn hoạt động.
- `npm run typecheck`, `npm run lint`, `npm run build` đều xanh.
- Kiểm chứng trên bản thật sau khi deploy.

## Kết quả build (24/12/2026)

- Commit `507adb9` trên `main`; typecheck, lint, build đều xanh.
- Kiểm chứng bản thật dạng khách: popup chi tiết Nước giặt Booster
  không còn khối Thông số; ảnh, giá 75.000đ / chiếc, Còn hàng, chọn số
  lượng, nút Mua hàng và Gọi shop tư vấn giữ nguyên.
