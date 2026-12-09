import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/siteUrl";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl().origin;

  return [
    {
      url: `${siteUrl}/`,
      priority: 1,
      changeFrequency: "monthly",
    },
    {
      url: `${siteUrl}/projects`,
      priority: 0.8,
      changeFrequency: "monthly",
    },
  ];
}
