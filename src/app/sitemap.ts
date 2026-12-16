import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/core/config/env";
import { listActiveProducts } from "@/modules/catalog/service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${siteUrl}/catalogo`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/servicios`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    {
      url: `${siteUrl}/calculadora-btu`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    { url: `${siteUrl}/resenas`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/privacidad`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/terminos`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const products = await listActiveProducts().catch(() => []);
  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${siteUrl}/catalogo/${product.slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticEntries, ...productEntries];
}
