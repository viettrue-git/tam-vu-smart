"use client";

import { use } from "react";
import { ProductForm } from "@/components/ProductForm";
import { OwnerOnly, PageHeader } from "@/components/ui";

export default function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <>
      <PageHeader title="Sửa sản phẩm" back={`/san-pham/${id}`} />
      <OwnerOnly>
        <ProductForm productId={Number(id)} />
      </OwnerOnly>
    </>
  );
}
