import type { Metadata } from "next";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Aviso de Privacidad",
};

export default async function PrivacidadPage() {
  const business = await getBusinessSettings();

  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12 text-xs leading-relaxed text-zinc-300 sm:text-sm">
      <div className="border-b border-[#27272a] pb-4">
        <h1 className="text-2xl font-black uppercase tracking-tight text-white">
          Aviso de Privacidad
        </h1>
        <p className="mt-1 text-xs text-zinc-500">
          {business.businessName} · {business.city}
        </p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          1. Responsable del tratamiento
        </h2>
        <p>
          En cumplimiento con la Ley Federal de Protección de Datos Personales en
          Posesión de los Particulares (LFPDPPP),{" "}
          <strong>{business.businessName}</strong>, con domicilio base en{" "}
          {business.baseAddress}, es responsable del uso y protección de sus datos
          personales.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          2. Datos personales que recabamos
        </h2>
        <p>
          Para prestar nuestros servicios de venta, cotización e instalación de
          aires acondicionados podemos solicitar: nombre completo, correo
          electrónico, número telefónico, domicilio de instalación, coordenadas
          GPS seleccionadas voluntariamente, especificaciones técnicas del sitio y,
          en el caso de cuentas empresariales, razón social y RFC.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          3. Finalidades del tratamiento
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-zinc-400">
          <li>Elaborar cotizaciones y dar seguimiento a sus órdenes de servicio.</li>
          <li>Coordinar visitas técnicas, entregas e instalaciones en su domicilio.</li>
          <li>Contactarle por teléfono, correo electrónico o WhatsApp sobre su folio.</li>
          <li>Publicar reseñas únicamente cuando el usuario las envíe y sean aprobadas.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
          4. Derechos ARCO y contacto
        </h2>
        <p>
          Usted puede ejercer en cualquier momento sus derechos de Acceso,
          Rectificación, Cancelación u Oposición (ARCO), así como revocar su
          consentimiento, escribiendo a{" "}
          <a
            href={`mailto:${business.contactEmail}`}
            className="font-semibold text-red-400 hover:underline"
          >
            {business.contactEmail}
          </a>
          .
        </p>
      </section>
    </article>
  );
}
