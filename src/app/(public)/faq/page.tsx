import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, HelpCircle } from "lucide-react";
import { BRAND_COVERAGE_AREAS } from "@/core/config/constants";
import { formatMxn } from "@/core/utils/format";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Preguntas Frecuentes",
  description:
    "Resuelve tus dudas sobre instalación básica, garantías, horarios, cobertura y mantenimiento de minisplits.",
};

export default async function FaqPage() {
  const business = await getBusinessSettings();

  const faqs = [
    {
      q: "¿Qué incluye la instalación básica de un minisplit?",
      a: "Incluye montaje de la unidad interior y el condensador usando el kit estándar de fábrica, perforación en muro convencional (ladrillo/block), vacío del sistema con bomba, prueba de hermeticidad, conexión a preparación eléctrica existente y puesta en marcha con medición de temperaturas.",
    },
    {
      q: "¿Qué no incluye la instalación básica?",
      a: "No incluye metros adicionales de tubería de cobre más allá del kit del equipo, cableado desde el centro de carga, pastilla termomagnética, bajada de 220V, canaleta decorativa ni renta de andamios. Puedes agregar estos conceptos desde el cotizador para ver un estimado real.",
    },
    {
      q: "¿Cuál es la zona de cobertura y el costo de traslado?",
      a: `Atendemos desde ${business.city} con cobertura en ${BRAND_COVERAGE_AREAS}. Los traslados dentro de un radio de ${business.freeRadiusKm} km desde nuestra base no tienen cargo adicional. Fuera de ese radio se suma ${formatMxn(business.extraKmRateMxn)} por km extra (cobertura estándar hasta ${business.maxCoverageKm} km).`,
    },
    {
      q: "¿Qué horarios de atención manejan?",
      a: `${business.businessHours}. Una vez enviada tu cotización, confirmamos contigo el día y bloque horario (mañana o tarde) por WhatsApp.`,
    },
    {
      q: "¿Cada cuánto tiempo debo darle mantenimiento a mi aire?",
      a: "Por el calor y polvo de Nuevo León recomendamos mantenimiento preventivo cada 6 meses (idealmente antes de iniciar el verano y al terminar la temporada fuerte). Así evitas fugas de agua, malos olores y aumentos en tu recibo de CFE.",
    },
    {
      q: "¿Tienen descuentos para negocios o varios equipos?",
      a: `Sí. Al cotizar ${business.volumeDiscountMinQty} o más equipos en una misma orden se aplica automáticamente ${business.volumeDiscountPercent}% de descuento en servicio. Además, las cuentas registradas como Empresa reciben ${business.b2bDiscountPercent}% adicional (configurable en tu perfil).`,
    },
    {
      q: "¿Puedo cancelar o reprogramar mi solicitud?",
      a: "Puedes cancelar directamente desde el detalle de tu orden en Mi Perfil mientras esté en estado Pendiente o Cotizado. Si ya fue agendada, escríbenos por WhatsApp con tu folio para reprogramarla sin problema.",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div className="space-y-3 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
          <HelpCircle className="h-3.5 w-3.5 text-[#dc2626]" />
          Centro de ayuda
        </span>
        <h1 className="text-3xl font-black uppercase tracking-tight text-white md:text-4xl">
          Preguntas <span className="text-[#dc2626]">frecuentes</span>
        </h1>
      </div>

      <div className="space-y-3">
        {faqs.map((item, idx) => (
          <details
            key={idx}
            className="group rounded-xl border border-[#27272a] bg-[#16161a] open:border-zinc-700"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-xs font-extrabold text-white sm:text-sm">
              <span>{item.q}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition group-open:rotate-180 group-open:text-[#dc2626]" />
            </summary>
            <p className="border-t border-[#27272a]/80 px-5 py-4 text-xs leading-relaxed text-zinc-400">
              {item.a}
            </p>
          </details>
        ))}
      </div>

      <div className="rounded-xl border border-[#27272a] bg-[#16161a] p-6 text-center">
        <p className="text-xs text-zinc-300">
          ¿Sigues con dudas? Calcula el costo de tu servicio en menos de 2 minutos.
        </p>
        <Link
          href="/cotizador"
          className="btn-rojo-premium mt-4 rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-wider"
        >
          Ir al cotizador
        </Link>
      </div>
    </div>
  );
}
