import { headers } from "next/headers";
import { siteConfig } from "@/data/site";
import { skillCategories } from "@/data/skills";
import { getSiteUrl } from "@/lib/siteUrl";
import { isPlaceholderUrl } from "@/lib/url";

/**
 * Serializes JSON-LD safely for inline <script> children by escaping characters
 * that could break out of a script block or alter JS line terminators.
 */
export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026")
    .replaceAll("\u2028", "\\u2028")
    .replaceAll("\u2029", "\\u2029");
}

/**
 * Server Component embedding schema.org Person and WebSite structured data
 * with the per-request CSP nonce and zero private contact details.
 */
export async function JsonLd() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const siteOrigin = getSiteUrl().origin;

  const sameAs = siteConfig.socials
    .map((social) => social.url)
    .filter((url) => !isPlaceholderUrl(url));

  const knowsAbout = Array.from(new Set(skillCategories.flatMap((category) => category.skills)));

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: siteConfig.name,
        jobTitle: siteConfig.tagline,
        url: siteOrigin,
        sameAs,
        alumniOf: {
          "@type": "EducationalOrganization",
          name: "National Institute of Technology, Surat",
        },
        knowsAbout,
      },
      {
        "@type": "WebSite",
        name: siteConfig.name,
        url: siteOrigin,
      },
    ],
  };

  return (
    <script type="application/ld+json" nonce={nonce}>
      {safeJsonLd(structuredData)}
    </script>
  );
}
