# Import sản phẩm từ file Excel khi nhập hàng

- Trạng thái: đã build (chủ duyệt phạm vi và mặc định ngày 21/12/2026;
  chờ chủ import thử trên app thật để nghiệm thu)
- Ngày tạo: 2026-12-21
- Thuộc epic: độc lập (tính năng một luồng duy nhất, không migration,
  không phân quyền mới nên không tách epic)

## Mục tiêu

Chủ nhập hàng số lượng lớn bằng file Excel thay vì gõ từng sản phẩm:
tải file mẫu, điền, chọn file trong app, xem trước kết quả từng dòng,
xác nhận là sản phẩm mới được tạo và số lượng vào tồn qua một phiếu
nhập như nhập tay.

## Trong phạm vi

- Nút "Nhập từ Excel" ở màn hình Nhập hàng (chỉ Chủ), mở màn hình
  import riêng: tải file mẫu, chọn file `.xlsx`, xem trước, chọn nhà
  cung cấp và cách trả tiền như nhập tay, bấm xác nhận mới ghi dữ liệu.
- Cột của file mẫu, khớp form sản phẩm hiện tại: Mã sản phẩm *,
  Tên sản phẩm *, Thương hiệu, Danh mục, Đơn vị, Giá bán *, Giá nhập,
  Số lượng nhập, Báo sắp hết khi còn, Bảo hành,
  Hiển thị online (Có/Không), Thông số.
  Đọc theo tên cột ở hàng tiêu đề, không phụ thuộc thứ tự cột.
- Dòng có mã chưa tồn tại: tạo sản phẩm mới. Dòng có mã đã tồn tại:
  cộng tồn qua phiếu nhập.
- Màn hình xem trước phân loại từng dòng: tạo mới / cộng tồn / lỗi kèm
  lý do và số dòng trong file; hiện tổng số dòng nhập được và tổng
  tiền nhập. Chưa bấm xác nhận thì chưa ghi gì vào dữ liệu.
- Danh mục ghi theo tên: trùng tên danh mục đã có thì dùng danh mục đó;
  tên chưa có thì tự tạo danh mục mới, liệt kê trong xem trước.
- Trùng mã trong cùng file: gộp số lượng thành một dòng trong xem
  trước, ghi rõ đã gộp từ những dòng nào.
- Giới hạn 500 dòng dữ liệu mỗi lần import; chỉ nhận `.xlsx` đúng mẫu.

## Ngoài phạm vi

- Import ảnh sản phẩm (thêm ảnh sau trong form sản phẩm như hiện tại).
- Sửa thông tin sản phẩm đã có qua Excel: với mã đã tồn tại, tên,
  giá bán, danh mục, đơn vị, bảo hành, thông số trong file bị bỏ qua,
  chỉ số lượng và giá nhập có tác dụng.
- File `.csv`, `.xls` cũ; import cho Nhân viên; đồng bộ tự động
  định kỳ từ file ngoài.

## Quy tắc nghiệp vụ và phân quyền

- Chủ: toàn quyền import. Nhân viên: không thấy nút và màn hình
  import (tab Nhập hàng vốn chỉ Chủ); dữ liệu vẫn khóa bởi RLS hiện
  có (sản phẩm, giá vốn, phiếu nhập đều chỉ Chủ ghi được).
- Tồn kho chỉ tăng qua `create_purchase` như nhập tay: một lần import
  là một phiếu nhập, tổng tiền = Σ (số lượng × giá nhập hiệu lực),
  nợ nhà cung cấp tăng thêm = tổng tiền − đã trả, đúng công thức hiện
  tại. Không cộng tồn ngoài phiếu nhập, không trừ tiền hai lần.
- Giá nhập hiệu lực: dòng có điền giá nhập thì dùng giá đó và cập
  nhật giá vốn mới nhất như nhập tay hiện tại; dòng để trống giá nhập
  thì sản phẩm đã có giữ giá vốn cũ, sản phẩm mới giá vốn 0.
  Xem trước hiện giá nhập hiệu lực của từng dòng.
- Số lượng nhập trống hoặc 0: chỉ tạo sản phẩm mới nếu mã chưa có;
  không tạo dòng phiếu nhập, không đổi tồn và giá vốn của sản phẩm
  đã có.
- Mã sản phẩm là khóa đối chiếu, cắt khoảng trắng hai đầu, giữ nguyên
  hoa thường như form hiện tại. Mã trống là dòng lỗi.
- Giá bán bắt buộc lớn hơn 0 với sản phẩm mới; với mã đã có, cột giá
  bán bị bỏ qua nên để trống cũng được.
- Sản phẩm mới hiển thị trên cửa hàng online theo cột trong file,
  để trống là Có như form hiện tại. Sản phẩm import chưa có ảnh;
  xem trước nhắc số sản phẩm mới chưa có ảnh để chủ bổ sung sau.
- Dòng lỗi không chặn dòng đúng: dòng lỗi bị loại khỏi lần nhập và
  liệt kê rõ trong xem trước; chủ sửa file rồi import lại phần còn
  thiếu, mã đã nhập thành công lần trước sẽ thành cộng tồn.
- Số tiền đọc được cả dạng số và dạng chữ có dấu phân cách nghìn
  (1.250.000 hoặc 1,250,000); số lượng là số nguyên không âm.

## Dữ liệu và migration

- Không migration mới: tạo danh mục và sản phẩm bằng quyền Chủ hiện
  có, tồn kho qua `create_purchase` hiện có.
- Thêm thư viện đọc/ghi Excel `exceljs`, chỉ tải ở màn hình import
  (đọc file người dùng chọn và tạo file mẫu để tải xuống). Cần chủ
  duyệt cài thêm thư viện này.
- Thứ tự ghi khi xác nhận: tạo danh mục mới → tạo sản phẩm mới với
  tồn 0 → một phiếu nhập cho mọi dòng số lượng lớn hơn 0. Phiếu nhập
  là một giao dịch trọn gói như hiện tại; nếu bước phiếu nhập lỗi,
  sản phẩm mới đã tạo vẫn còn với tồn 0 và import lại cùng file sẽ
  đối chiếu thành cộng tồn, không tạo trùng, không cộng tồn hai lần.

## Tiêu chí nghiệm thu

- [ ] Tải file mẫu từ màn hình import, điền thử vài dòng, import được;
      xem trước đúng phân loại tạo mới / cộng tồn / lỗi kèm lý do
- [ ] Sau xác nhận: sản phẩm mới xuất hiện đúng thông tin và giá;
      tồn tăng đúng số lượng; phiếu nhập mới đúng tổng tiền, đã trả
      và nợ nhà cung cấp như nhập tay cùng số liệu
- [ ] Dòng lỗi (thiếu mã/tên, sản phẩm mới thiếu giá bán, số lượng
      âm) bị loại và báo rõ số dòng; dòng đúng vẫn nhập được
- [ ] Trùng mã trong file được gộp số lượng; danh mục mới được tạo
      và hiện trong xem trước trước khi xác nhận
- [ ] Nhân viên không thấy màn hình import; giá nhập không lộ ra
      ngoài quyền Chủ
- [x] `npm run typecheck`, `npm run lint`, `npm run build` đạt
- [ ] App thật: kiểm tra chỉ đọc màn hình import; chủ tự import thử
      một file nhỏ để chứng minh luồng ghi, hoặc yêu cầu rõ việc tạo
      dữ liệu thử kèm cách dọn

## Ghi chú khi làm và bài học

- Chủ duyệt toàn bộ mặc định đề xuất ngày 21/12/2026 ("oki code đi"),
  sau khi xác nhận cách hiểu: một lần import là một phiếu nhập của một
  nhà cung cấp để chốt số tiền nhập và nợ.
- Build ngày 21/12/2026: màn hình `/nhap-hang/import` (chỉ Chủ), nút
  "Nhập từ Excel" ở màn hình Nhập hàng, logic đọc/kiểm tra ở
  `src/lib/excelImport.ts`, thư viện `exceljs` tải động chỉ ở màn hình
  import. Typecheck, lint, build đều đạt; route `/nhap-hang/import`
  có trong bản build.
- Quyết định phát sinh khi code, giữ đúng tinh thần ticket:
  - Mã thuộc sản phẩm đã ngừng bán là dòng lỗi, yêu cầu mở bán lại
    trong app trước, thay vì tự kích hoạt lại khi import.
  - Trùng mã trong file gộp ở màn hình xem trước; khi ghi phiếu nhập
    vẫn ghi theo từng dòng gốc để tổng tiền khớp file, dòng để trống
    giá nhập ghi trước để giá vốn cuối cùng là giá đã điền.
  - Sản phẩm mới số lượng 0 có điền giá nhập thì ghi giá vốn trực
    tiếp như form sản phẩm.
- Đã kiểm tra logic bằng bộ test chạy ngoài app: đối chiếu mã, gộp
  trùng, giá nhập trống giữ giá vốn cũ, tiền dạng chữ có dấu phân
  cách, dòng lỗi từng loại, tạo file mẫu và đọc lại, đọc cả file mẫu
  giao kèm kế hoạch — tất cả đạt.
- Chưa kiểm chứng: import thật trên app thật (tạo sản phẩm, cộng tồn,
  phiếu nhập, nợ nhà cung cấp) và hiển thị trên điện thoại. Chủ tự
  import thử một file nhỏ để nghiệm thu; build xanh không chứng minh
  luồng ghi dữ liệu thật đã đúng.
- File mẫu giao kèm kế hoạch ngày 21/12/2026 để chủ điền thử trước;
  nút tải file mẫu trong app tạo đúng cùng cột và hướng dẫn.
