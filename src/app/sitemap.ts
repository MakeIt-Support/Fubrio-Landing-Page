import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://fubrio.in";
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/#services`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/#work`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/#journal`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/#about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/#team`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/#contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
  ];
}
