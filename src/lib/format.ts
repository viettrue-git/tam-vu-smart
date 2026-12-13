export const fmtMoney = (n: number | null | undefined) => (n ?? 0).toLocaleString("vi-VN") + "đ";
export const fmtNum = (n: number | null | undefined) => (n ?? 0).toLocaleString("vi-VN");

/** "1.250.000" | "1250000đ" → 1250000 */
export const parseMoney = (s: string) => {
  const v = parseInt(s.replace(/\D/g, ""), 10);
  return isNaN(v) ? 0 : v;
};

/** Bỏ dấu tiếng Việt để tìm kiếm: "Nồi cơm" → "noi com" */
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();

/** Đăng nhập bằng số điện thoại: chuyển thành email nội bộ cho Supabase Auth. */
export const phoneToEmail = (phone: string) => `${phone.replace(/\D/g, "")}@tamvusmart.app`;

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
export const todayVN = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

export const addDays = (isoDate: string, days: number) => {
  const d = new Date(isoDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
export const fmtDateLong = (isoDate: string) => {
  const d = new Date(isoDate + "T00:00:00Z");
  const [y, m, day] = isoDate.split("-");
  return `${WEEKDAYS[d.getUTCDay()]}, ${day}/${m}/${y}`;
};
export const fmtDateShort = (isoDate: string) => {
  const [, m, d] = isoDate.split("-");
  return `${d}/${m}`;
};
export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });

export const errMsg = (e: unknown) => {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Có lỗi xảy ra, vui lòng thử lại";
};
