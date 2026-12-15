import Link from "next/link";
import {
  ClipboardList,
  DollarSign,
  ExternalLink,
  Landmark,
  LayoutDashboard,
  MessageSquareQuote,
  Package,
  Settings,
  Tag,
} from "lucide-react";
import { LogoutButton } from "@/core/ui/logout-button";

export type AdminNavKey =
  | "dashboard"
  | "orders"
  | "payments"
  | "catalog"
  | "pricing"
  | "coupons"
  | "reviews"
  | "settings";

export function AdminNav({
  active,
  pendingReviews = 0,
  pendingPayments = 0,
}: {
  active: AdminNavKey;
  pendingReviews?: number;
  pendingPayments?: number;
}) {
  const linkClass = (isActive: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
      isActive
        ? "bg-[#dc2626] text-white shadow-md shadow-red-950/40"
        : "text-zinc-400 hover:bg-zinc-800/80 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#27272a] bg-[#121215]/95 shadow-md backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-600 shadow-[0_0_10px_#dc2626]" />
          <Link
            href="/admin"
            className="text-xs font-black uppercase tracking-widest text-white"
          >
            Consola
          </Link>
        </div>

        <nav className="flex flex-wrap items-center gap-1">
          <Link href="/admin" className={linkClass(active === "dashboard")}>
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>Resumen</span>
          </Link>
          <Link href="/admin/ordenes" className={linkClass(active === "orders")}>
            <ClipboardList className="h-3.5 w-3.5" />
            <span>Órdenes</span>
          </Link>
          <Link href="/admin/pagos" className={linkClass(active === "payments")}>
            <Landmark className="h-3.5 w-3.5" />
            <span>Pagos</span>
            {pendingPayments > 0 && (
              <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 text-[10px] font-black text-zinc-950">
                {pendingPayments}
              </span>
            )}
          </Link>
          <Link href="/admin/catalogo" className={linkClass(active === "catalog")}>
            <Package className="h-3.5 w-3.5" />
            <span>Catálogo</span>
          </Link>
          <Link href="/admin/precios" className={linkClass(active === "pricing")}>
            <DollarSign className="h-3.5 w-3.5" />
            <span>Precios</span>
          </Link>
          <Link href="/admin/cupones" className={linkClass(active === "coupons")}>
            <Tag className="h-3.5 w-3.5" />
            <span>Cupones</span>
          </Link>
          <Link href="/admin/resenas" className={linkClass(active === "reviews")}>
            <MessageSquareQuote className="h-3.5 w-3.5" />
            <span>Reseñas</span>
            {pendingReviews > 0 && (
              <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 text-[10px] font-black text-zinc-950">
                {pendingReviews}
              </span>
            )}
          </Link>
          <Link
            href="/admin/configuracion"
            className={linkClass(active === "settings")}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Config.</span>
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 transition hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sitio</span>
          </Link>
          <LogoutButton
            label="Salir"
            className="rounded-lg border border-red-900 bg-red-950/40 px-2.5 py-1.5 text-[11px] uppercase tracking-wider hover:bg-red-900 hover:text-white"
          />
        </div>
      </div>
    </header>
  );
}
