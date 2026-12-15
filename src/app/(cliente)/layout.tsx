import Link from "next/link";
import { Home, ShieldCheck } from "lucide-react";
import { requireUser } from "@/core/security/guards";
import { LogoutButton } from "@/core/ui/logout-button";

export const dynamic = "force-dynamic";

export default async function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("/login");

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-[#27272a] bg-[#16161a]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 transition hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Inicio</span>
          </Link>

          <Link
            href="/perfil"
            className="text-sm font-black tracking-wider text-white"
          >
            SERVI<span className="text-[#dc2626]">CLIMAS</span>
          </Link>

          <div className="flex items-center gap-3">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-lg border border-red-900 bg-red-950/40 px-2.5 py-1.5 text-[11px] font-bold uppercase text-red-300 transition hover:bg-red-900 hover:text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <LogoutButton label="Salir" />
          </div>
        </div>
      </nav>
      <main className="flex-1">{children}</main>
    </>
  );
}
