import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cửa hàng Nhà Cu Zin — Đồ gia dụng chính hãng",
  description:
    "Xem sản phẩm, giá bán và đặt hàng từ xa tại Nhà Cu Zin. Shop gọi xác nhận và giao hàng tận nơi.",
  openGraph: {
    title: "Cửa hàng Nhà Cu Zin",
    description: "Đồ gia dụng chính hãng — xem hàng, chọn món, shop giao tận nơi.",
    type: "website",
    locale: "vi_VN",
  },
};

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
