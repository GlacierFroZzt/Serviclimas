import type { Metadata } from "next";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Términos y Condiciones",
};

export default async function TerminosPage() {
  const business = await getBusinessSettings();

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-xs leading-relaxed text-zinc-300 sm:text-sm">
      <div className="border-b border-[#27272a] pb-4">
        <h1 className="text-2xl font-black uppercase tracking-tight text-white">
          Términos y Condiciones
        </h1>
        <p className="mt-1 text-xs text-zinc-500">
          {business.businessName} · {business.city}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          1. Cotizaciones en línea
        </h2>
        <p>
          Los montos generados en el cotizador digital son estimaciones basadas en
          la información proporcionada por el cliente. El precio definitivo puede
          ajustarse en caso de requerir metros adicionales de tubería, cableado
          eléctrico extraordinario, andamios o maniobras no indicadas en la
          solicitud, previa autorización del cliente.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          2. Agenda y cancelaciones
        </h2>
        <p>
          Las fechas de instalación se confirman una vez revisada la solicitud y la
          disponibilidad de cuadrillas. El cliente puede cancelar directamente desde
          su perfil mientras la orden se encuentre en estado{" "}
          <strong>Pendiente</strong> o <strong>Cotizado</strong>. Para cambios
          posteriores, comuníquese por WhatsApp o al correo{" "}
          <a
            href={`mailto:${business.contactEmail}`}
            className="font-semibold text-red-400 hover:underline"
          >
            {business.contactEmail}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          3. Condiciones del domicilio
        </h2>
        <p>
          El cliente deberá garantizar acceso seguro al inmueble y a las áreas de
          instalación (azotea, centro de carga y muros) en el horario programado.
        </p>
      </section>
    </article>
  );
}
