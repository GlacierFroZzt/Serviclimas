import type { Metadata } from "next";
import { requireAdmin } from "@/core/security/guards";
import { AdminNav } from "@/modules/admin/components/admin-nav";
import { countPendingReviews } from "@/modules/reviews/service";
import { SettingsForm } from "@/modules/settings/components/settings-form";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Configuración | Admin",
};

export default async function AdminConfiguracionPage() {
  await requireAdmin();
  const [settings, pendingReviews] = await Promise.all([
    getBusinessSettings(),
    countPendingReviews(),
  ]);

  return (
    <div className="min-h-screen bg-[#09090b]">
      <AdminNav active="settings" pendingReviews={pendingReviews} />

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <div>
          <h1 className="text-lg font-black uppercase tracking-tight text-white">
            Configuración del negocio
          </h1>
          <p className="text-xs text-zinc-500">
            Actualiza los datos públicos de contacto y el número de WhatsApp
            utilizado en las cotizaciones.
          </p>
        </div>

        <SettingsForm initial={settings} />
      </main>
    </div>
  );
}
