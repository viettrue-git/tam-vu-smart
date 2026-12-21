# Tài liệu sản phẩm — BMad rút gọn

Thư mục này giữ các quyết định sản phẩm của Tâm Vũ Smart theo tinh thần
BMad Method, ở dạng rút gọn: ticket là bản đặc tả, kế hoạch vừa đủ theo độ
lớn của việc, và chỉ chủ dự án mới đánh dấu nghiệm thu.

Quy trình tổng thể và luật riêng của dự án nằm ở `AGENTS.md` ở gốc repo.

## Cấu trúc

```text
docs/product/
  README.md                  # file này
  stories/                   # story độc lập cho việc nhỏ
    YYYY-MM-DD-<ten-story>.md
  epics/                     # tính năng trung bình/lớn
    <ten-epic>/
      epic.md
      prd.md                 # chỉ khi cần làm rõ bài toán/phạm vi
      ux.md                  # chỉ khi có màn hình/luồng mới
      architecture.md        # chỉ khi có dữ liệu/migration/phân quyền mới
      stories/
        01-<ten-story>.md
        02-<ten-story>.md
```

## Trạng thái ticket

- `chờ duyệt` — đã viết, chủ dự án chưa chốt; chưa code.
- `đã duyệt` — phạm vi đã chốt, sẵn sàng build.
- `đang làm` — đang code/kiểm tra.
- `đã build` — code đã push và kiểm tra kỹ thuật xong, chờ nghiệm thu.
- `đã nghiệm thu` — chủ dự án xác nhận dùng được.
- `tạm dừng` — ghi rõ lý do và điều kiện mở lại.

## Mẫu story

```markdown
# <Tên story>

- Trạng thái: chờ duyệt
- Ngày tạo: YYYY-MM-DD
- Thuộc epic: <tên epic hoặc "độc lập">

## Mục tiêu

Người dùng nhìn thấy/làm được gì sau khi xong, nói bằng lời thường ngày.

## Trong phạm vi

- ...

## Ngoài phạm vi

- ...

## Quy tắc nghiệp vụ và phân quyền

- Chủ: ...
- Nhân viên: ...
- Công thức tiền/tồn kho/công nợ (nếu có): ...

## Dữ liệu và migration

- Không có / migration `NNNN_<ten>.sql` do chủ dự án chạy trên Supabase.

## Tiêu chí nghiệm thu

- [ ] Điều kiểm tra được 1
- [ ] Điều kiểm tra được 2
- [ ] `npm run typecheck`, `npm run lint`, `npm run build` đạt
- [ ] App thật hiển thị đúng (kiểm tra chỉ đọc, trừ khi có yêu cầu khác)

## Ghi chú khi làm và bài học

- Quyết định phát sinh, lỗi đã gặp, phần chưa kiểm chứng.
```

## Mẫu epic

```markdown
# <Tên epic>

- Trạng thái: chờ duyệt
- Ngày tạo: YYYY-MM-DD

## Vấn đề và mục tiêu

Hiện nay bất tiện ở đâu; xong epic này thì điều gì phải đúng.

## Trong phạm vi / ngoài phạm vi

- Trong: ...
- Ngoài: ...

## Yêu cầu

1. ...
2. ...

## Màn hình và luồng chính

- ...

## Dữ liệu, phân quyền và migration

- Bảng/cột/hàm mới: ...
- Chủ: ...
- Nhân viên: ...
- Migration: ...

## Stories theo thứ tự

1. `stories/01-....md` — ...
2. `stories/02-....md` — ...

## Rủi ro và điểm cần chủ dự án chốt

- ...

## Nghiệm thu epic

- [ ] Toàn bộ story đã nghiệm thu
- [ ] Đối chiếu kết quả thật với yêu cầu ở trên
```

## Đầu việc đang chờ

- `stories/2026-12-19-thang-truoc-chi-phi-bao-cao.md` — thêm bộ lọc
  “Tháng trước” cho Chi phí và Báo cáo (chờ duyệt).
- `stories/2026-12-21-import-san-pham-excel.md` — import sản phẩm từ
  file Excel khi nhập hàng: file mẫu, xem trước từng dòng, tạo sản
  phẩm mới và cộng tồn qua một phiếu nhập (đã build 21/12/2026, chờ
  chủ import thử để nghiệm thu).
- `epics/cua-hang-online/` — cửa hàng online cho khách vãng lai: xem/tìm
  sản phẩm, giỏ hàng, hoàn tất đơn, thông báo cho chủ, xác nhận và giao
  hàng (đã duyệt thiết kế 19/12/2026; story 1 đã build và kiểm chứng trên app thật,
  chờ chủ nghiệm thu rồi làm story 2).
