import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import { BRAND_COVERAGE_AREAS } from "@/core/config/constants";
import { buildDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { getBusinessSettings } from "@/modules/settings/service";

export async function PublicFooter() {
  const business = await getBusinessSettings();
  const whatsappUrl = buildDirectWhatsAppUrl(
    business.whatsappPhone,
    `Hola ${business.businessName}, me gustaría solicitar información sobre instalación de aire acondicionado.`
  );
  const year = new Date().getFullYear();

  return (
    <>
      <footer className="relative z-10 mt-20 border-t border-[#27272a] bg-[#101013]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 md:grid-cols-3">
          <div className="space-y-3">
            <span className="text-lg font-black tracking-wider text-white">
              {business.businessName.toUpperCase() === "SERVICLIMAS" ? (
                <>
                  SERVI<span className="text-[#dc2626]">CLIMAS</span>
                </>
              ) : (
                business.businessName
              )}
            </span>
            <p className="max-w-xs text-xs leading-relaxed text-zinc-400">
              Venta, instalación y servicio profesional de aire acondicionado desde{" "}
              {business.city}, con cobertura en {BRAND_COVERAGE_AREAS}. Cotización
              transparente con ubicación GPS.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-zinc-400">
            <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-zinc-200">
              Navegación
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
              <li>
                <Link href="/" className="transition hover:text-white">
                  Inicio
                </Link>
              </li>
              <li>
                <Link href="/catalogo" className="transition hover:text-white">
                  Catálogo
                </Link>
              </li>
              <li>
                <Link href="/servicios" className="transition hover:text-white">
                  Servicios
                </Link>
              </li>
              <li>
                <Link href="/calculadora-btu" className="transition hover:text-white">
                  Calculadora BTU
                </Link>
              </li>
              <li>
                <Link href="/cotizador" className="transition hover:text-white">
                  Cotizador
                </Link>
              </li>
              <li>
                <Link href="/resenas" className="transition hover:text-white">
                  Reseñas
                </Link>
              </li>
              <li>
                <Link href="/faq" className="transition hover:text-white">
                  Preguntas frecuentes
                </Link>
              </li>
              <li>
                <Link href="/privacidad" className="transition hover:text-white">
                  Aviso de Privacidad
                </Link>
              </li>
              <li>
                <Link href="/terminos" className="transition hover:text-white">
                  Términos y Condiciones
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-xs text-zinc-400">
            <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-zinc-200">
              Contacto
            </h3>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#dc2626]" />
                <span>{business.baseAddress}</span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#dc2626]" />
                <span>{business.businessHours}</span>
              </li>
              <li className="flex items-start gap-2">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#dc2626]" />
                <a
                  href={`mailto:${business.contactEmail}`}
                  className="transition hover:text-white"
                >
                  {business.contactEmail}
                </a>
              </li>
            </ul>
            {(business.facebookUrl || business.instagramUrl) && (
              <div className="flex items-center gap-3 pt-2 text-[11px] font-bold">
                {business.facebookUrl && (
                  <a
                    href={business.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-300 transition hover:text-white"
                  >
                    Facebook
                  </a>
                )}
                {business.instagramUrl && (
                  <a
                    href={business.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-300 transition hover:text-white"
                  >
                    Instagram
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-[#27272a]/80 py-5 text-center text-[11px] text-zinc-500">
          © {year} {business.businessName} · {business.city}. Todos los derechos
          reservados.
        </div>
      </footer>

      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25d366] text-zinc-950 shadow-xl shadow-black/50 transition hover:scale-105 hover:bg-[#20ba56]"
      >
        <MessageCircle className="h-6 w-6 fill-zinc-950/15" />
      </a>
    </>
  );
}
