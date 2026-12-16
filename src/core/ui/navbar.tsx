import Link from "next/link";
import { AirVent, Calculator, ShieldCheck, User, Wrench } from "lucide-react";
import { getCurrentAppUser } from "@/modules/auth/service";
import { getBusinessSettings } from "@/modules/settings/service";
import { LogoutButton } from "./logout-button";

export async function PublicNavbar() {
  const [user, business] = await Promise.all([
    getCurrentAppUser().catch(() => null),
    getBusinessSettings(),
  ]);

  const brand = business.businessName.trim() || "SERVICLIMAS";
  const hasDefaultSplit = brand.toUpperCase() === "SERVICLIMAS";

  return (
    <nav className="sticky top-0 z-50 border-b border-[#27272a] bg-[#16161a]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link
          href="/"
          className="text-xl font-black tracking-wider text-white transition hover:opacity-90"
        >
          {hasDefaultSplit ? (
            <>
              SERVI<span className="text-[#dc2626]">CLIMAS</span>
            </>
          ) : (
            brand
          )}
        </Link>

        <div className="hidden items-center gap-5 text-xs font-semibold text-zinc-300 lg:flex">
          <Link href="/catalogo" className="transition hover:text-white">
            Catálogo
          </Link>
          <Link href="/servicios" className="transition hover:text-white">
            Servicios
          </Link>
          <Link href="/calculadora-btu" className="transition hover:text-white">
            Calculadora BTU
          </Link>
          <Link href="/resenas" className="transition hover:text-white">
            Reseñas
          </Link>
          <Link href="/faq" className="transition hover:text-white">
            FAQ
          </Link>
          <Link
            href="/cotizador"
            className="inline-flex items-center gap-1.5 text-zinc-100 transition hover:text-[#dc2626]"
          >
            <Calculator className="h-3.5 w-3.5" />
            Cotizador
          </Link>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          {user ? (
            <>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-900/80 bg-red-950/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-red-300 transition hover:bg-red-900/70 hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              {(user.role === "tecnico" || user.role === "admin") && (
                <Link
                  href="/tecnico"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-200 transition hover:border-[#dc2626] hover:text-white"
                >
                  <Wrench className="h-3.5 w-3.5 text-[#dc2626]" />
                  <span className="hidden md:inline">Técnico</span>
                </Link>
              )}
              <Link
                href="/mis-equipos"
                className="hidden items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-xs font-bold text-zinc-200 transition hover:border-zinc-600 hover:text-white sm:inline-flex"
              >
                <AirVent className="h-3.5 w-3.5 text-[#dc2626]" />
                <span className="hidden md:inline">Mis Equipos</span>
              </Link>
              <Link
                href="/perfil"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#27272a] px-3.5 py-2 text-xs font-bold text-white shadow-md transition hover:bg-zinc-700"
              >
                <User className="h-3.5 w-3.5" />
                <span>Mi Perfil</span>
              </Link>
              <LogoutButton className="hidden rounded-lg border border-zinc-800 px-2.5 py-2 hover:border-red-900/70 sm:inline-flex" />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-2 py-1.5 text-xs font-semibold text-zinc-300 transition hover:text-white"
              >
                Entrar
              </Link>
              <Link
                href="/registro"
                className="rounded-lg bg-[#dc2626] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-red-950/30 transition hover:bg-red-700"
              >
                Registrarme
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
