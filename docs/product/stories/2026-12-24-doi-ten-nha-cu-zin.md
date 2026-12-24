# Đổi tên hiển thị của app thành Nhà Cu Zin

- Trạng thái: đã duyệt (chủ dự án duyệt tối 24/12/2026)
- Ngày tạo: 2026-12-24
- Thuộc epic: độc lập

## Mục tiêu

Mọi chỗ người dùng nhìn thấy tên "Tâm Vũ Smart" đều thành "Nhà Cu Zin",
đồng bộ với tên quán đã đổi trong cài đặt tối 24/12/2026. Chủ dự án gửi
ảnh màn hình đăng nhập còn ghi "Tâm Vũ Smart" và dặn đổi hết tên trang
về Nhà Cu Zin.

## Trong phạm vi

- Màn hình đăng nhập: tiêu đề lớn "Nhà Cu Zin".
- Tiêu đề thẻ trình duyệt và mô tả trang (`src/app/layout.tsx`),
  gồm tên khi thêm vào màn hình chính trên iPhone.
- Tên app khi cài PWA (`src/app/manifest.ts`): name "Nhà Cu Zin",
  short_name "Cu Zin".
- Dòng chữ nhỏ trên trang Tra cứu sản phẩm.
- Tiêu đề/mô tả khi chia sẻ link cửa hàng online
  (`src/app/cua-hang/layout.tsx`): "Cửa hàng Nhà Cu Zin...".
- Tên dự phòng của cửa hàng khi chưa tải được cài đặt.
- Tiêu đề sheet hướng dẫn trong file mẫu import Excel.

## Ngoài phạm vi

- Không đổi tên repo GitHub, tên project Vercel, tên miền
  tam-vu-smart.vercel.app (chủ dự án tự thêm nha-cu-zin.vercel.app
  trên Vercel nếu muốn).
- Không đổi dữ liệu, tài khoản đăng nhập hay cài đặt cửa hàng (đã là
  Nhà Cu Zin).
- Biểu tượng app đã cài trên điện thoại có thể giữ tên cũ cho tới khi
  gỡ và cài lại; đây là hành vi của điện thoại, không sửa bằng code.

## Quy tắc nghiệp vụ và phân quyền

- Chỉ đổi chữ hiển thị; không đụng tiền, tồn kho, công nợ, phân quyền.
- Không migration.

## Tiêu chí nghiệm thu

- Mở trang đăng nhập: tiêu đề "Nhà Cu Zin".
- Thẻ trình duyệt và link chia sẻ cửa hàng hiện Nhà Cu Zin.
- `npm run typecheck`, `npm run lint`, `npm run build` đều xanh.
- Kiểm chứng trên bản thật sau khi deploy.
