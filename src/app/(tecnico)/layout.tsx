import Link from "next/link";
import { ShieldCheck, Wrench } from "lucide-react";
import { requireTechnician } from "@/core/security/guards";
import { LogoutButton } from "@/core/ui/logout-button";

export default async function TecnicoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireTechnician();

  return (
    <div className="min-h-screen bg-[#09090b]">
      <header className="sticky top-0 z-40 border-b border-[#27272a] bg-[#121215]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link
            href="/tecnico"
            className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-white"
          >
            <Wrench className="h-4 w-4 text-[#dc2626]" />
            <span>Portal Técnico</span>
          </Link>

          <div className="flex items-center gap-2">
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-lg border border-red-900 bg-red-950/40 px-2.5 py-1.5 text-[11px] font-bold text-red-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}
            <LogoutButton
              label="Salir"
              className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-[11px]"
            />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </div>
  );
}
