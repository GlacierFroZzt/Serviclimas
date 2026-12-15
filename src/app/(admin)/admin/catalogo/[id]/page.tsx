import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { ProductForm } from "@/modules/catalog/components/product-form";
import { getProductForAdminById } from "@/modules/catalog/service";
import { countPendingReviews } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editar Equipo | Admin",
};

export default async function AdminCatalogoEditarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const [product, pendingReviews] = await Promise.all([
    getProductForAdminById(id).catch(() => null),
    countPendingReviews(),
  ]);

  if (!product) notFound();

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="catalog" pendingReviews={pendingReviews} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <div>
          <Link
            href="/admin/catalogo"
            className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-zinc-400 hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Volver al catálogo
          </Link>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Editar: {product.name}
          </h1>
        </div>
        <ProductForm initial={product} />
      </main>
    </div>
  );
}
