# Tâm Vũ Smart

Ứng dụng quản lý bán hàng đồ gia dụng cho cửa hàng Tâm Vũ Smart. Dùng chủ yếu trên điện thoại, cài lên màn hình chính như một app (PWA).

**Chức năng:** đăng nhập bằng số điện thoại · tra cứu giá/tồn kho (tìm không dấu, quét mã vạch) · bán tại quầy · nhập sổ cuối ngày · lịch sử & huỷ đơn · nhập hàng, công nợ nhà cung cấp · tồn kho, kiểm kho · chi phí vận hành hằng ngày (điện nước, mặt bằng, lương, sửa chữa…) · báo cáo doanh thu/lãi/lãi sau chi phí, xuất Excel (CSV) · cửa hàng online `/cua-hang` cho khách vãng lai xem hàng, thêm giỏ và hoàn tất đơn · phân quyền Chủ / Nhân viên.

**Công nghệ:** Next.js 15 (App Router, TypeScript, Tailwind CSS 4) · Supabase (PostgreSQL, Auth, Row Level Security).

## Phân quyền

| | Chủ | Nhân viên |
|---|---|---|
| Tra cứu, xem giá bán, tồn kho | ✓ | ✓ |
| Bán hàng, nhập sổ cuối ngày | ✓ | ✓ (sổ bù tối đa 7 ngày) |
| Huỷ đơn | mọi đơn | đơn của mình, trong ngày |
| Xem giá nhập, lãi, báo cáo | ✓ | ✗ |
| Nhập hàng, kiểm kho, sửa sản phẩm, nhà cung cấp, nhân viên | ✓ | ✗ |
| Chi phí vận hành hằng ngày | ✓ | ✗ |

Quyền được kiểm tra ngay trong cơ sở dữ liệu (RLS + hàm `security definer`): nhân viên không đọc được giá nhập kể cả khi gọi API trực tiếp. Tồn kho chỉ thay đổi qua các hàm `create_sale`, `cancel_sale`, `create_purchase`, `adjust_stock`, nên không bị lệch.

## Cài đặt lần đầu

1. **Tạo dự án Supabase** (miễn phí) tại https://supabase.com → New project. Chọn vùng Singapore cho nhanh.
2. **Tạo cơ sở dữ liệu:** Supabase Dashboard → SQL Editor → dán toàn bộ `supabase/migrations/0001_init.sql` → Run, rồi làm tương tự lần lượt với `0002_grants.sql`, `0003_receipt.sql`, `0004_product_images.sql`, `0005_expenses.sql` và `0006_online_catalog.sql`.
   Muốn có dữ liệu mẫu để thử thì chạy thêm `supabase/seed.sql`.
3. **Tắt đăng ký công khai:** Authentication → Sign In / Providers → tắt *Allow new users to sign up* (tài khoản chỉ do chủ tạo).
4. **Cấu hình:** sao chép `.env.local.example` thành `.env.local`, điền 3 giá trị ở Project Settings → API.
5. **Cài và tạo tài khoản chủ:**
   ```bash
   npm install
   npm run create-owner -- 0912345678 matkhau123 "Tên chủ cửa hàng"
   ```
6. **Chạy thử trên máy:** `npm run dev` → mở http://localhost:3000, đăng nhập bằng số điện thoại vừa tạo.
   Thêm nhân viên trong *Tài khoản → Nhân viên*.

## Đưa lên mạng (Vercel, miễn phí)

1. Đẩy mã nguồn lên GitHub (file `.env.local` đã được bỏ qua, không bị đưa lên).
2. https://vercel.com → Add New Project → chọn repo → thêm 3 biến môi trường như trong `.env.local` → Deploy.
3. Mở link Vercel trên điện thoại → menu trình duyệt → **Thêm vào màn hình chính**.

## Ghi chú

- Mã sản phẩm có thể dùng chính mã vạch in trên hộp; khi quét, app tìm đúng sản phẩm. Quét mã cần Chrome trên Android (iPhone hiện chưa hỗ trợ, gõ mã vào ô tìm kiếm).
- Giá nhập của sản phẩm tự cập nhật theo phiếu nhập gần nhất. Lãi của mỗi đơn tính theo giá nhập tại thời điểm bán.
- Xuất Excel tạo file `.csv` mở được bằng Excel/Google Sheets.

## Chi phí vận hành

Chủ vào mục **Chi phí** để ghi các khoản chi ngoài nhập hàng: điện nước, mặt bằng, lương nhân viên, vận chuyển, sửa chữa/xây dựng, vật tư, thuế/phí, marketing… Mỗi khoản gồm ngày chi, danh mục, nội dung, số tiền, tiền mặt/chuyển khoản, người nhận và ghi chú. Có thể lọc theo kỳ/danh mục, tìm kiếm, sửa/xoá và xuất Excel (CSV).

Báo cáo tự cộng chi phí vận hành trong kỳ và tính **Lãi sau chi phí = Lãi gộp − Chi phí vận hành**. Tiền nhập hàng không bị trừ hai lần vì giá vốn hàng đã bán đã nằm trong lãi gộp.

## Cửa hàng online cho khách vãng lai

Trang công khai `/cua-hang` cho khách chưa đăng nhập xem/tìm sản phẩm (ảnh, giá bán, thông số, bảo hành, còn/hết hàng), thêm nhiều món với số lượng vào giỏ rồi hoàn tất đơn bằng họ tên, số điện thoại và địa chỉ nhận hàng; đặt xong khách nhận mã đơn và shop gọi lại xác nhận. Chỉ sản phẩm đang bán và được bật **Hiển thị trên cửa hàng online** mới xuất hiện; khách không bao giờ thấy giá nhập hay dữ liệu nội bộ; giá và tổng tiền do máy chủ tính. Đơn mới hiện trong **Bán hàng → Đơn online** (chỉ Chủ xem, có huy hiệu số đơn mới); Chủ xác nhận mới trừ kho và ghi doanh thu, huỷ đơn đã xác nhận thì hoàn kho. Cần chạy `supabase/migrations/0006_online_catalog.sql` và `0007_online_orders.sql` trên Supabase. Thông báo Telegram khi có đơn mới là story tiếp theo trong `docs/product/epics/cua-hang-online/`.

## In hóa đơn (máy in nhiệt)

1. Chủ vào *Tài khoản → Hóa đơn & máy in*: điền tên, địa chỉ, SĐT cửa hàng, chọn khổ giấy 58/80 mm, khai báo tài khoản ngân hàng để in mã VietQR.
2. Trên điện thoại Android: cài app **RawBT** (hoặc app in của hãng máy in), ghép Bluetooth với máy in, rồi bật RawBT trong *Cài đặt → Kết nối → In* để nó thành dịch vụ in của Android.
3. Bán hàng → *Lưu đơn* → hộp thoại in tự mở → chọn máy in. In lại đơn cũ ở *Bán hàng → Lịch sử*.

Đơn chuyển khoản có mã VietQR kèm sẵn số tiền và nội dung `DH<số đơn>`, khách quét bằng app ngân hàng bất kỳ. Đây là phiếu bán hàng, không phải hóa đơn điện tử VAT.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy thử trên máy |
| `npm run build` / `npm start` | Bản chạy thật |
| `npm run typecheck` / `npm run lint` | Kiểm tra mã |
| `npm run create-owner -- <sđt> <mật khẩu> "<tên>"` | Tạo tài khoản chủ |
