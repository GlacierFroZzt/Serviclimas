import { SERVICE_AREA_MUNICIPALITIES } from "@/core/config/constants";
import { getSiteUrl } from "@/core/config/env";
import { serializeJsonLd } from "@/core/seo/json-ld";
import { PublicFooter } from "@/core/ui/footer";
import { PublicNavbar } from "@/core/ui/navbar";
import { sanitizePhoneDigits } from "@/core/utils/format";
import { getBusinessSettings } from "@/modules/settings/service";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const business = await getBusinessSettings();
  const siteUrl = getSiteUrl();
  const phoneDigits = sanitizePhoneDigits(business.whatsappPhone);
  const sameAs = [business.facebookUrl, business.instagramUrl].filter(Boolean);

  const hvacJsonLd = {
    "@context": "https://schema.org",
    "@type": "HVACBusiness",
    name: business.businessName,
    url: siteUrl,
    image: `${siteUrl}/opengraph-image`,
    description:
      "Venta, instalación profesional, mantenimiento preventivo, diagnóstico y recarga de gas de minisplits y aires acondicionados en Santiago, Allende, Montemorelos y el Área Metropolitana de Monterrey, Nuevo León.",
    ...(phoneDigits ? { telephone: `+${phoneDigits}` } : {}),
    email: business.contactEmail,
    priceRange: "$$",
    currenciesAccepted: "MXN",
    paymentAccepted: "Transferencia SPEI, Efectivo",
    address: {
      "@type": "PostalAddress",
      streetAddress: business.baseAddress,
      addressLocality: "Santiago",
      addressRegion: "NL",
      addressCountry: "MX",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: business.baseLat,
      longitude: business.baseLng,
    },
    areaServed: SERVICE_AREA_MUNICIPALITIES.map((name) => ({
      "@type": "City",
      name,
    })),
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "08:00",
        closes: "19:00",
      },
    ],
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(hvacJsonLd) }}
      />
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </>
  );
}
