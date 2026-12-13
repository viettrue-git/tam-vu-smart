"use client";

import { ProductForm } from "@/components/ProductForm";
import { OwnerOnly, PageHeader } from "@/components/ui";

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Thêm sản phẩm" back="/tra-cuu" />
      <OwnerOnly>
        <ProductForm />
      </OwnerOnly>
    </>
  );
}
