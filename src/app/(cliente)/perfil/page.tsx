import type { Metadata } from "next";
import Link from "next/link";
import {
  AirVent,
  Calendar,
  ChevronRight,
  FolderOpen,
  MapPin,
  Plus,
  User,
} from "lucide-react";
import { requireUser } from "@/core/security/guards";
import { OrderStatusBadge } from "@/core/ui/status-badge";
import {
  formatDateOnly,
  formatDateTime,
  formatMxn,
} from "@/core/utils/format";
import { ProfileForm } from "@/modules/auth/components/profile-form";
import { listOrdersForCustomer } from "@/modules/orders/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mi Perfil",
};

export default async function PerfilPage() {
  const user = await requireUser("/login?redirect_url=/perfil");
  const orders = await listOrdersForCustomer(user.id);

  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-8">
      {/* Profile header + editable form */}
      <section className="space-y-6 rounded-xl border border-[#27272a] bg-[#16161a] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#27272a] pb-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-red-800 bg-red-950/40 text-red-500">
              <User className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[10px] font-extrabold uppercase tracking-widest text-red-400">
                Cuenta {user.role}
              </span>
              <h1 className="text-lg font-black uppercase tracking-tight text-white">
                {user.name}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!user.phone && (
              <span className="rounded-full border border-amber-800 bg-amber-950/50 px-3 py-1 text-[10px] font-bold text-amber-300">
                Agrega tu teléfono para confirmar visitas
              </span>
            )}
            <Link
              href="/mis-equipos"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-white transition hover:border-[#dc2626]"
            >
              <AirVent className="h-3.5 w-3.5 text-[#dc2626]" />
              Mis equipos
            </Link>
          </div>
        </div>

        <ProfileForm
          initial={{
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            companyName: user.companyName,
            rfc: user.rfc,
            fiscalRegime: user.fiscalRegime,
            fiscalZipCode: user.fiscalZipCode,
            cfdiUse: user.cfdiUse,
            billingEmail: user.billingEmail,
            defaultAddress: user.defaultAddress,
          }}
        />
      </section>

      {/* Order history */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-[#27272a] pb-3">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Mis solicitudes ({orders.length})
            </h2>
            <p className="text-[11px] text-zinc-500">
              Historial completo de cotizaciones e instalaciones.
            </p>
          </div>
          <Link
            href="/cotizador"
            className="btn-rojo-premium rounded-lg px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nueva</span>
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#16161a]/40 py-14 text-center text-xs text-zinc-400">
            <FolderOpen className="mx-auto mb-2 h-6 w-6 text-zinc-600" />
            <p>Aún no has realizado ninguna cotización de aire acondicionado.</p>
            <Link
              href="/cotizador"
              className="mt-4 inline-flex text-xs font-bold text-red-400 hover:underline"
            >
              Crear mi primera cotización →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/ordenes/${order.id}`}
                className="group flex flex-col justify-between gap-4 rounded-xl border border-[#27272a] bg-[#16161a] p-5 transition hover:border-zinc-600 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-white">
                      {order.folio}
                    </span>
                    <OrderStatusBadge status={order.status} compact />
                    <span className="text-[11px] text-zinc-400">
                      {order.serviceName}
                    </span>
                  </div>

                  <p className="flex items-center gap-1.5 truncate text-xs text-zinc-400">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-600" />
                    <span className="truncate">{order.address}</span>
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[10px] text-zinc-500">
                    <span>Registrado: {formatDateTime(order.createdAt)}</span>
                    {order.scheduledDate && (
                      <span className="inline-flex items-center gap-1 font-semibold text-indigo-300">
                        <Calendar className="h-3 w-3" />
                        Programado: {formatDateOnly(order.scheduledDate)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[#27272a] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <span className="block text-[9px] font-bold uppercase text-zinc-500">
                      Total
                    </span>
                    <span className="text-sm font-black text-white">
                      {formatMxn(order.totalMxn)}
                    </span>
                  </div>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-zinc-200 transition group-hover:bg-[#dc2626] group-hover:text-white">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
