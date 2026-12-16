import type { Metadata } from "next";
import Link from "next/link";
import { AirVent, Building2, FileText, Search, Users } from "lucide-react";
import { requireAdmin } from "@/core/security/guards";
import { formatDateTime, formatMxn } from "@/core/utils/format";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import {
  getAdminNavCounts,
  listCustomersForAdmin,
} from "@/modules/admin/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clientes | Admin",
};

export default async function AdminClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const query = sp.q ?? "";

  const [customers, navCounts] = await Promise.all([
    listCustomersForAdmin(query),
    getAdminNavCounts(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="clients" {...navCounts} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-white">
              <Users className="h-5 w-5 text-[#dc2626]" />
              Directorio de clientes ({customers.length})
            </h1>
            <p className="text-xs text-zinc-500">
              Cuentas particulares y empresas con su histórico de consumo y
              equipos registrados.
            </p>
          </div>
          <form action="/admin/clientes" method="GET" className="flex gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Nombre, correo, teléfono, RFC..."
                className="input-oscuro w-60 pl-9 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-zinc-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-700 cursor-pointer"
            >
              Buscar
            </button>
          </form>
        </div>

        {customers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272a] bg-[#121215] py-12 text-center text-xs text-zinc-500">
            No se encontraron clientes con ese criterio.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#27272a] bg-[#121215]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#27272a] bg-[#0c0c0f] text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Contacto</th>
                  <th className="px-4 py-3">Tipo / CFDI</th>
                  <th className="px-4 py-3 text-right">Órdenes</th>
                  <th className="px-4 py-3 text-right">Equipos</th>
                  <th className="px-4 py-3 text-right">Total cotizado</th>
                  <th className="px-4 py-3 text-right">Alta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272a]/70 text-zinc-300">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-zinc-900/40">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/ordenes?q=${encodeURIComponent(c.name)}`}
                        className="font-bold text-white hover:text-red-400"
                      >
                        {c.name}
                      </Link>
                      {c.companyName && (
                        <p className="text-[10px] text-zinc-400">{c.companyName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p>{c.email}</p>
                      <p className="font-mono text-[10px] text-zinc-500">
                        {c.phone || "Sin teléfono"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            c.role === "empresa"
                              ? "bg-indigo-950/80 text-indigo-300"
                              : "bg-zinc-800 text-zinc-300"
                          }`}
                        >
                          {c.role === "empresa" && <Building2 className="h-3 w-3" />}
                          {c.role}
                        </span>
                        {c.rfc && (
                          <span className="inline-flex items-center gap-1 rounded bg-blue-950/70 px-1.5 py-0.5 font-mono text-[9px] text-blue-300">
                            <FileText className="h-2.5 w-2.5" />
                            {c.rfc}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-white">
                      {c.ordersCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      <span className="inline-flex items-center gap-1 text-zinc-300">
                        <AirVent className="h-3 w-3 text-zinc-500" />
                        {c.unitsCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                      {formatMxn(c.totalSpentMxn)}
                    </td>
                    <td className="px-4 py-3 text-right text-[10px] text-zinc-500">
                      {formatDateTime(c.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
