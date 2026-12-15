import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Edit3, Eye, EyeOff, Plus, Star, Trash2 } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { formatMxn } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  deleteProductAction,
  toggleProductActiveAction,
} from "@/modules/catalog/actions";
import { listAllProductsForAdmin } from "@/modules/catalog/service";
import { countPendingReviews } from "@/modules/reviews/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Catálogo | Admin",
};

export default async function AdminCatalogoPage() {
  await requireAdmin();
  const [products, pendingReviews] = await Promise.all([
    listAllProductsForAdmin(),
    countPendingReviews(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="catalog" pendingReviews={pendingReviews} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-black uppercase tracking-tight text-white">
              Catálogo de equipos ({products.length})
            </h1>
            <p className="text-xs text-zinc-500">
              Administra modelos, precios, stock, destacados del carrusel 3D e
              imágenes en Vercel Blob.
            </p>
          </div>
          <Link
            href="/admin/catalogo/nuevo"
            className="btn-rojo-premium rounded-lg px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider"
          >
            <Plus className="h-4 w-4" />
            <span>Nuevo equipo</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#121215] p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-zinc-800 bg-[#09090b]">
                  <Image
                    src={p.imageUrl}
                    alt={p.name}
                    fill
                    sizes="96px"
                    className="object-contain p-1.5"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-white">
                      {p.name}
                    </span>
                    {p.isFeatured && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                        <Star className="h-2.5 w-2.5 fill-amber-400" />
                        Carrusel
                      </span>
                    )}
                    {!p.isActive && (
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-400">
                        Oculto
                      </span>
                    )}
                    {p.badge && (
                      <span className="rounded bg-red-950/60 px-2 py-0.5 text-[10px] font-bold uppercase text-red-300">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400">
                    {p.brand} · {p.tonnage} Ton · {p.voltage}
                    {p.isInverter ? " · Inverter" : ""} · Stock:{" "}
                    <strong className="text-white">{p.stock}</strong> · Orden:{" "}
                    {p.sortOrder}
                  </p>
                  <p className="font-mono text-xs font-bold text-white">
                    {formatMxn(p.priceMxn)}
                    {p.compareAtPriceMxn && (
                      <span className="ml-2 text-zinc-500 line-through">
                        {formatMxn(p.compareAtPriceMxn)}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/admin/catalogo/${p.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-zinc-700"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </Link>
                <form action={toggleProductActiveAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <input
                    type="hidden"
                    name="nextActive"
                    value={String(!p.isActive)}
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-300 transition hover:text-white cursor-pointer"
                  >
                    {p.isActive ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Ocultar
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Mostrar
                      </>
                    )}
                  </button>
                </form>
                <form action={deleteProductAction}>
                  <input type="hidden" name="id" value={p.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-900 bg-rose-950/40 px-3 py-1.5 text-xs font-bold text-rose-300 transition hover:bg-rose-900 hover:text-white cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
