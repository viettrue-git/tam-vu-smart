# Trang đầu khi vào app là Đơn online (cho Chủ)

- Trạng thái: đã build (chủ dự án duyệt tối 24/12/2026; chờ nghiệm thu)
- Ngày tạo: 2026-12-24
- Thuộc epic: độc lập

## Mục tiêu

Chủ shop mở app là thấy ngay trang Đơn online để xử lý đơn khách đặt,
không phải bấm qua mục khác. Hiện tại trang chủ chuyển thẳng tới Tra cứu
sản phẩm (`/tra-cuu`) cho mọi vai trò.

Nguồn yêu cầu: Thanh Tâm nhắn qua Messenger tối 24/12/2026
("Đơn online cho trang đầu tiên"), chủ dự án xác nhận làm cùng đợt đổi
tên quán thành "Nhà Cu Zin" và cập nhật địa chỉ trong cài đặt cửa hàng
(hai việc đó là sửa dữ liệu cài đặt, không thuộc story này).

## Trong phạm vi

- Trang gốc `/` (trang đầu khi vào app) chuyển hướng theo vai trò:
  - Chủ (`owner`): tới `/ban-hang/don-online`.
  - Nhân viên (`staff`): giữ nguyên `/tra-cuu` như hiện tại, vì nhân
    viên không được xem đơn online.
- Chưa đăng nhập: giữ nguyên luồng hiện tại (vào app thì bị chuyển tới
  trang đăng nhập).

## Ngoài phạm vi

- Không đổi thứ tự mục trong thanh điều hướng dưới cùng.
- Không đổi trang đích sau khi đăng nhập ở các đường dẫn sâu (deep link)
  mà người dùng tự mở.
- Không thêm thông báo, huy hiệu hay âm thanh cho đơn mới.

## Quy tắc nghiệp vụ và phân quyền

- Chủ: mở app thấy Đơn online đầu tiên.
- Nhân viên: mở app thấy Tra cứu sản phẩm như cũ; không lộ đường dẫn
  đơn online cho nhân viên qua trang đầu.
- Không đụng dữ liệu tiền, tồn kho, công nợ. Không migration mới.

## Cách làm dự kiến

- `src/app/(app)/page.tsx` thành server component: lấy user và profile
  (cùng cách `src/app/(app)/layout.tsx` đang làm), rồi `redirect` theo
  `profile.role`.
- Đăng nhập xong (`src/app/login/page.tsx`) và mở từ biểu tượng app
  (`start_url` trong `src/app/manifest.ts`) đều về trang gốc `/` thay vì
  `/tra-cuu`, để trang gốc chọn trang đầu theo vai trò; nếu không, Chủ
  đăng nhập xong vẫn vào Tra cứu như cũ.
- Nếu không lấy được profile (chưa đăng nhập, tài khoản khoá): chuyển
  tới `/tra-cuu` để layout xử lý tiếp như hiện tại, tránh vòng lặp.

## Tiêu chí nghiệm thu

- Đăng nhập tài khoản Chủ, mở trang gốc: thấy trang Đơn online.
- Đăng nhập tài khoản Nhân viên, mở trang gốc: thấy Tra cứu sản phẩm.
- `npm run typecheck`, `npm run lint`, `npm run build` đều xanh.
- Kiểm chứng trên bản thật sau khi deploy bằng tài khoản Chủ.

## Kết quả build (24/12/2026)

- Commit `4a1977d` trên `main`; typecheck, lint, build đều xanh.
- Kiểm chứng bản thật bằng tài khoản Chủ: mở trang gốc vào thẳng
  `/ban-hang/don-online` (lần tải đầu còn bản cũ, sau khi deploy xong thì
  đúng). Chưa kiểm chứng bằng tài khoản Nhân viên trên bản thật.
- Cùng đợt, theo yêu cầu của Thanh Tâm: tên cửa hàng trong cài đặt đổi
  thành "Nhà Cu Zin", địa chỉ "Số nhà 21 - Đội 8 - Vân Côn - An Khánh -
  Hà Nội" (kiểm chứng trên trang cửa hàng công khai).
