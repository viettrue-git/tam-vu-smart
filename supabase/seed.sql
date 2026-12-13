-- Dữ liệu MẪU để chạy thử (không bắt buộc). Chạy sau 0001_init.sql.
-- Xoá đi khi bắt đầu nhập hàng thật:  delete from products; delete from suppliers;

insert into public.suppliers (name, phone) values ('Gia dụng Minh Phát', '0901000111'), ('Điện máy Hoà Bình', '0902000222');

with c as (select id, name from public.categories)
insert into public.products (code, name, brand, category_id, price, stock, min_stock, warranty, specs)
values
  ('NC018', 'Nồi cơm điện 1.8L HM-18', 'HomeMax', (select id from c where name = 'Nồi cơm'), 890000, 12, 5, '12 tháng',
    '[{"k":"Dung tích","v":"1.8 lít"},{"k":"Công suất","v":"700W"},{"k":"Xuất xứ","v":"Việt Nam"}]'),
  ('NC015', 'Nồi cơm điện tử 1.5L KC-15D', 'Kitchy', (select id from c where name = 'Nồi cơm'), 1450000, 3, 5, '24 tháng',
    '[{"k":"Dung tích","v":"1.5 lít"},{"k":"Công suất","v":"860W"},{"k":"Xuất xứ","v":"Thái Lan"}]'),
  ('CH026', 'Chảo chống dính 26cm', 'Kitchy', (select id from c where name = 'Chảo & nồi'), 245000, 24, 8, '6 tháng',
    '[{"k":"Đường kính","v":"26 cm"},{"k":"Dùng bếp từ","v":"Có"}]'),
  ('QD050', 'Quạt đứng 5 cánh CB-50', 'CoolBreeze', (select id from c where name = 'Quạt'), 650000, 8, 4, '12 tháng',
    '[{"k":"Công suất","v":"55W"},{"k":"Số tốc độ","v":"3"}]'),
  ('MX015', 'Máy xay sinh tố 1.5L HB-15', 'HomeMax', (select id from c where name = 'Máy xay'), 590000, 2, 4, '12 tháng',
    '[{"k":"Dung tích","v":"1.5 lít"},{"k":"Công suất","v":"450W"}]'),
  ('AS018', 'Ấm siêu tốc inox 1.8L', 'Bếp Việt', (select id from c where name = 'Ấm đun'), 315000, 15, 6, '12 tháng',
    '[{"k":"Dung tích","v":"1.8 lít"},{"k":"Công suất","v":"1500W"}]'),
  ('HT003', 'Bộ hộp thủy tinh 3 món', 'Kitchy', (select id from c where name = 'Hộp đựng'), 189000, 30, 10, '',
    '[{"k":"Chất liệu","v":"Thủy tinh chịu nhiệt"}]');

insert into public.product_costs (product_id, cost)
select id, case code
  when 'NC018' then 640000 when 'NC015' then 1080000 when 'CH026' then 160000 when 'QD050' then 470000
  when 'MX015' then 410000 when 'AS018' then 210000 when 'HT003' then 120000 end
from public.products;
