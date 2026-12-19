# Tâm Vũ Smart — hướng dẫn cho AI coding agent

Tâm Vũ Smart là PWA ưu tiên điện thoại cho cửa hàng hàng gia dụng: tra cứu
sản phẩm/giá/tồn kho, bán tại quầy, sổ bán hàng, nhập hàng và nợ nhà cung
cấp, kiểm kho, chi phí vận hành, báo cáo doanh thu/lãi, xuất CSV, in hóa
đơn nhiệt và VietQR.

Stack: Next.js App Router, TypeScript, Tailwind CSS, Supabase
(PostgreSQL/Auth/Row Level Security). Màn hình chính nằm trong
`src/app/(app)`; migration database nằm trong `supabase/migrations`.

## Quy trình BMad rút gọn

Từ 19/12/2026, dự án áp dụng BMad Method ở dạng rút gọn do Muse vận hành
(không cài bộ máy BMad chính thức vào repo). Tài liệu quy trình và mẫu
epic/story nằm ở `docs/product/README.md`.

Mỗi đầu việc đi qua các hoạt động cần thiết trong bốn hoạt động sau, không
bắt buộc đủ cả bốn:

1. **Clarify** — vì sao làm, điều gì phải đúng, điều gì không được thay
   đổi, phần nào ngoài phạm vi.
2. **Plan** — yêu cầu, màn hình/luồng, dữ liệu, phân quyền, thứ tự story,
   tiêu chí nghiệm thu.
3. **Build & Verify** — code từng story nhỏ, review diff, chạy kiểm tra,
   push, kiểm tra app thật.
4. **Learn & Adjust** — đối chiếu kết quả với yêu cầu, ghi quyết định và
   bài học vào ticket, điều chỉnh kế hoạch khi thực tế khác dự kiến.

Phân loại độ lớn:

- **Việc nhỏ, rõ ràng:** một story ngắn trong `docs/product/stories/`, rồi
  build luôn sau khi chủ dự án duyệt phạm vi.
- **Tính năng trung bình:** một epic trong `docs/product/epics/<ten-epic>/`
  gồm yêu cầu, phân quyền và các story theo thứ tự; chủ dự án duyệt trước
  khi code.
- **Tính năng lớn/rủi ro cao:** thêm PRD, UX và kiến trúc dữ liệu/migration
  vào thư mục epic; chia nhiều story, có điểm dừng duyệt ở yêu cầu, thiết kế
  dữ liệu/phân quyền, từng story và nghiệm thu.

Ticket là bản đặc tả: quyết định đã chốt ghi vào epic/story, không để phiên
làm việc sau phải đoán lại từ lịch sử chat. Chỉ đánh dấu story/epic là
“đã nghiệm thu” khi chủ dự án xác nhận; build xong mới là “đã build”.

## Luật riêng của dự án

- Phân biệt rõ vai **Chủ** và **Nhân viên** ở cả giao diện lẫn dữ liệu
  Supabase/RLS. Ẩn tab không đủ để bảo vệ dữ liệu; chi phí, giá vốn, báo
  cáo lãi và nhập hàng là dữ liệu nhạy cảm của Chủ.
- Tiền, tồn kho và công nợ phải nêu rõ công thức trong ticket, tránh
  cộng/trừ trùng. Ví dụ: lãi sau chi phí = lãi gộp − chi phí vận hành;
  tiền nhập hàng không trừ lại vì giá vốn đã nằm trong lãi gộp.
- Thay đổi database đi bằng migration mới có số thứ tự tiếp theo trong
  `supabase/migrations`; không sửa migration đã chạy. Chủ dự án tự chạy
  SQL trên Supabase theo hướng dẫn; không bao giờ yêu cầu gửi mật khẩu,
  token hay khóa quản trị trong chat.
- Thay đổi tồn kho đi qua các hàm database hiện có (`create_sale`,
  `cancel_sale`, `create_purchase`, `adjust_stock`) trừ khi ticket ghi rõ
  lý do phá lệ.
- Giao diện ưu tiên điện thoại, thao tác nhanh tại quầy, chữ tiếng Việt rõ
  ràng; theo đúng pattern route/component/data-access hiện có của app.
- Trước khi push: chạy `npm run typecheck`, `npm run lint` và
  `npm run build`; báo cáo trung thực kết quả từng lệnh. Build xanh không
  chứng minh database thật hay bản deploy đã đúng.
- Chỉ push trong phạm vi repo được cấp quyền; kiểm tra head của nhánh đích
  trước khi ghi và đọc lại các file đã push để đối chiếu.
- Kiểm tra app thật mặc định chỉ đọc. Không tạo/sửa/xoá dữ liệu thật nếu
  chủ dự án chưa yêu cầu rõ; nêu tên các luồng ghi dữ liệu còn chưa kiểm
  chứng.
- Đăng nhập kiểm tra chỉ qua luồng nhập an toàn; không dùng, lưu hay lặp
  lại mật khẩu gửi trong chat.
