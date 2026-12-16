import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { BRAND_COVERAGE_AREAS } from "@/core/config/constants";
import { getSiteUrl } from "@/core/config/env";
import { serializeJsonLd } from "@/core/seo/json-ld";
import { formatMxn } from "@/core/utils/format";
import {
  getProductBySlug,
  listRelatedProducts,
} from "@/modules/catalog/service";
import { buildDirectWhatsAppUrl } from "@/modules/notifications/whatsapp";
import { getBusinessSettings } from "@/modules/settings/service";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Equipo no encontrado" };
  const siteUrl = getSiteUrl();
  const imageUrl = product.imageUrl.startsWith("http")
    ? product.imageUrl
    : `${siteUrl}${product.imageUrl}`;
  return {
    title: `${product.name} (${product.tonnage} Ton)`,
    description: `${product.description} Venta e instalación en Santiago, Allende, Montemorelos y Monterrey, N.L.`,
    openGraph: {
      title: `${product.name} (${product.tonnage} Ton) | SERVICLIMAS`,
      description: product.description,
      images: [{ url: imageUrl, alt: product.name }],
    },
  };
}

export default async function ProductoDetallePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, business] = await Promise.all([
    listRelatedProducts(product.id, 3),
    getBusinessSettings(),
  ]);

  const suggestedAreaMax = Math.round(product.btu / 750);
  const waUrl = buildDirectWhatsAppUrl(
    business.whatsappPhone,
    `Hola ${business.businessName}, me interesa el equipo ${product.name} (${formatMxn(product.priceMxn)}). ¿Tienen disponibilidad?`
  );

  const siteUrl = getSiteUrl();
  const productImageUrl = product.imageUrl.startsWith("http")
    ? product.imageUrl
    : `${siteUrl}${product.imageUrl}`;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: [productImageUrl],
    brand: { "@type": "Brand", name: product.brand },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/catalogo/${product.slug}`,
      priceCurrency: "MXN",
      price: Number(product.priceMxn).toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/PreOrder",
      seller: { "@type": "Organization", name: business.businessName },
    },
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <Link
        href="/catalogo"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver al catálogo
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-[#27272a] bg-[#0c0c0e] lg:col-span-6">
          {product.badge && (
            <span className="absolute left-4 top-4 z-10 rounded bg-[#dc2626] px-3 py-1 text-xs font-black uppercase tracking-wider text-white">
              {product.badge}
            </span>
          )}
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-contain p-8"
            priority
          />
        </div>

        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#27272a] bg-[#16161a] p-6 sm:p-8 lg:col-span-6">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-red-400">
                {product.brand}
              </span>
              <h1 className="mt-1 text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
                {product.name}
              </h1>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-white">
                {formatMxn(product.priceMxn)}
              </span>
              <span className="font-mono text-xs font-bold text-zinc-500">
                MXN (solo equipo)
              </span>
              {product.compareAtPriceMxn && (
                <span className="text-sm text-zinc-500 line-through">
                  {formatMxn(product.compareAtPriceMxn)}
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-zinc-300">
              {product.description}
            </p>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Capacidad
                </span>
                <span className="mt-0.5 block text-xs font-bold text-white">
                  {product.tonnage} Ton ({product.btu.toLocaleString("es-MX")} BTU)
                </span>
              </div>
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Voltaje
                </span>
                <span className="mt-0.5 block text-xs font-bold text-white">
                  {product.voltage}
                </span>
              </div>
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Tecnología
                </span>
                <span className="mt-0.5 block text-xs font-bold text-white">
                  {product.isInverter ? "Inverter" : "Estándar On/Off"}
                </span>
              </div>
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Operación
                </span>
                <span className="mt-0.5 block text-xs font-bold text-white">
                  {product.mode === "frio_calor" ? "Frío / Calor" : "Solo Frío"}
                </span>
              </div>
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Área sugerida (N.L.)
                </span>
                <span className="mt-0.5 block text-xs font-bold text-white">
                  Hasta ~{suggestedAreaMax} m²
                </span>
              </div>
              <div className="rounded-lg border border-[#27272a] bg-[#0c0c0e] p-3">
                <span className="block text-[10px] font-bold uppercase text-zinc-500">
                  Disponibilidad
                </span>
                <span className="mt-0.5 block text-xs font-bold text-emerald-400">
                  {product.stock > 0
                    ? `${product.stock} disponibles`
                    : "Sobre pedido"}
                </span>
              </div>
            </div>

            <ul className="space-y-1.5 pt-2 text-xs text-zinc-400">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                <span>Disponible para entrega e instalación en {BRAND_COVERAGE_AREAS}.</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-red-400" />
                <span>Instalación profesional para conservar la garantía del fabricante.</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/cotizador?equipo=${encodeURIComponent(product.slug)}`}
              className="btn-rojo-premium flex-1 rounded-lg py-3.5 text-xs font-extrabold uppercase tracking-wider"
            >
              <Calculator className="h-4 w-4" />
              <span>Cotizar con instalación</span>
            </Link>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#25d366] px-5 py-3.5 text-xs font-black uppercase tracking-wider text-zinc-950 transition hover:bg-[#20ba56]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
            Otros equipos del catálogo
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/catalogo/${r.slug}`}
                className="group overflow-hidden rounded-xl border border-[#27272a] bg-[#16161a] p-4 transition hover:border-zinc-600"
              >
                <div className="relative mb-3 h-32 w-full rounded-lg bg-[#0c0c0e]">
                  <Image
                    src={r.imageUrl}
                    alt={r.name}
                    fill
                    sizes="33vw"
                    className="object-contain p-2"
                  />
                </div>
                <p className="text-sm font-black uppercase text-white group-hover:text-red-400">
                  {r.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {r.tonnage} Ton · {r.voltage}
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  {formatMxn(r.priceMxn)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
