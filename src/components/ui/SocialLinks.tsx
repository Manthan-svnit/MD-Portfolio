import { GithubIcon, LinkedinIcon } from "@/components/ui/icons";
import { siteConfig } from "@/data/site";
import { getUsableUrl } from "@/lib/url";

/**
 * Row of accessible social links (GitHub and LinkedIn) filtered via `getUsableUrl`.
 */
export function SocialLinks() {
  const usableSocials = siteConfig.socials
    .map((item) => ({
      label: item.label,
      url: getUsableUrl(item.url),
    }))
    .filter((item): item is { label: string; url: string } => item.url !== null);

  if (usableSocials.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {usableSocials.map((social) => {
        const isGithub = social.label.toLowerCase().includes("github");
        const isLinkedin = social.label.toLowerCase().includes("linkedin");
        const ariaLabel = `${social.label} profile (opens in a new tab)`;

        return (
          <a
            key={social.label}
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ariaLabel}
            className="glass glass-hover inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--neon)]"
          >
            {isGithub ? (
              <GithubIcon size={20} />
            ) : isLinkedin ? (
              <LinkedinIcon size={20} />
            ) : (
              <span className="px-2 text-xs font-medium">{social.label}</span>
            )}
          </a>
        );
      })}
    </div>
  );
}
