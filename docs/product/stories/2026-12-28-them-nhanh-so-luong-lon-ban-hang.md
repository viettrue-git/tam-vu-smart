# Thêm nhanh số lượng lớn khi bán hàng tại quầy

- Trạng thái: đã build (chủ dự án duyệt tối 28/12/2026; chờ nghiệm thu)
- Ngày tạo: 2026-12-28
- Thuộc epic: độc lập

## Mục tiêu

Chị Tâm bán hàng tại quầy: tìm sản phẩm rồi bấm Thêm chỉ vào giỏ
1 cái, muốn bán số lượng lớn phải vào giỏ bấm tăng từng cái.
Cho nhập thẳng số lượng ngay lúc thêm.

Nguồn yêu cầu: chủ dự án nhắn tối 28/12/2026 kèm ảnh màn hình
Bán hàng tìm "đèn thờ".

## Trong phạm vi

- Ô tìm kiếm ở Bán hàng tại quầy: mỗi dòng gợi ý có thêm ô nhập
  **số lượng** (mặc định 1, bàn phím số) cạnh nút Thêm. Gõ 60 rồi
  bấm Thêm là vào giỏ 60 cái một lần.
- Sản phẩm đã có trong giỏ: số lượng nhập cộng thêm vào số đang có.
- Không vượt tồn kho: nhập quá số còn lại thì chỉ thêm tới mức
  tồn kho (dòng gợi ý đã hiện "còn X" để đối chiếu).
- Lưới thẻ sản phẩm: số lượng đang chọn trên thẻ (huy hiệu góc
  phải) bấm vào sửa trực tiếp được bằng bàn phím số, không phải
  bấm thẻ nhiều lần; sửa về 0 thì bỏ khỏi giỏ.
- Áp dụng luôn cho Sổ cuối ngày (dùng chung ô tìm kiếm), vì cùng
  thao tác thêm hàng số lượng lớn.

## Ngoài phạm vi

- Nhập hàng giữ nguyên cách cũ (thêm từng sản phẩm rồi nhập số
  lượng nhập ở dòng hàng), tránh đổi thói quen đang dùng.
- Không đổi giá, thanh toán, trừ kho: vẫn trừ kho khi Lưu đơn qua
  `create_sale` như hiện tại. Không migration.

## Quy tắc nghiệp vụ và phân quyền

- Chỉ đổi cách nhập số lượng trên giao diện; tiền và tồn kho tính
  như cũ, database vẫn chặn bán quá tồn.
- Cả Chủ và Nhân viên đều dùng được như trang Bán hàng hiện tại.

## Tiêu chí nghiệm thu

- Tìm "đèn thờ", gõ số lượng 60, bấm Thêm: giỏ hiện 60 sản phẩm,
  tổng tiền đúng 60 × giá bán.
- Nhập số lượng lớn hơn tồn kho: giỏ chỉ nhận tối đa bằng tồn kho.
- Bấm huy hiệu số lượng trên thẻ, sửa số, giỏ cập nhật ngay.
- `npm run typecheck`, `npm run lint`, `npm run build` đều xanh.
- Kiểm chứng trên bản thật bằng thao tác thêm vào giỏ rồi bỏ ra,
  không lưu đơn thử.

## Kết quả build (28/12/2026)

- Commit `6eb8f2b` trên `main`; typecheck, lint, build đều xanh.
- Kiểm chứng bản thật: tìm "đèn thờ", nhập 60, Thêm một lần → giỏ
  60 sản phẩm / 3.000.000đ; bấm huy hiệu trên thẻ sửa về 5 →
  250.000đ; sửa về 0 giỏ trống. Không lưu đơn thử.
