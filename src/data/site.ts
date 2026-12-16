import { projects } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import { getUsableUrl } from "@/lib/url";
import type {
  CodingConfig,
  HeroChipsConfig,
  HeroDomain,
  HeroSceneConfig,
  ResolvedHeroChip,
  ResolvedHeroDomain,
  SiteConfig,
} from "@/types";

export const siteConfig: SiteConfig = {
  name: "Manthan Dhangar",
  initials: "MD",
  tagline: "AI & Full-Stack Developer",
  introLine: "Hello! I'm",
  email: "manthanmd21@gmail.com",
  phone: "+91-9316564230",
  showPhone: true,
  location: "Surat, Gujarat, India",
  socials: [
    {
      label: "LinkedIn",
      url: "https://www.linkedin.com/in/manthan-dhangar-243632315/",
    },
    {
      label: "GitHub",
      url: "https://github.com/Manthan-svnit",
    },
  ],
  resumePath: "/resume.pdf",
  navLinks: [
    { label: "Home", href: "#home" },
    { label: "About", href: "#about" },
    { label: "Experience", href: "#experience" },
    { label: "Projects", href: "#projects" },
    { label: "Skills", href: "#skills" },
    { label: "Contact", href: "#contact" },
  ],
  aboutBio: [
    [
      "I'm a ",
      { highlight: "B.Tech + M.Tech student in Artificial Intelligence" },
      " at the National Institute of Technology, Surat. I enjoy turning AI ideas into complete products: the retrieval and language-model pipeline behind the scenes, and a fast, polished interface in front of it.",
    ],
    [
      "My projects range from a ",
      { highlight: "retrieval-augmented generation (RAG)" },
      " document assistant built with FastAPI, LlamaIndex, FAISS and Groq, to full-stack platforms in ",
      { highlight: "Next.js, React, Node.js and Firebase" },
      " with payments and admin dashboards, and a cross-platform ",
      { highlight: "Flutter" },
      " app that categorises bank transactions automatically. I work across Python, C/C++, JavaScript, SQL and Dart, and use Git, GitHub, Vercel and Render to ship them.",
    ],
    [
      "Outside coursework, I secured ",
      { highlight: "3rd prize" },
      " at a hackathon with ChatPDF, have competed in several others, and sharpen my problem-solving on Codeforces and LeetCode (",
      { highlight: "100+ problems solved" },
      "). I also contribute to the developer community at NIT Surat through GDG, ACM and CEV, from technical work to organising events and bootcamps.",
    ],
  ],
};

export const coding: CodingConfig = {
  github: {
    username: "Manthan-svnit",
    url: "https://github.com/Manthan-svnit",
  },
  leetcode: {
    username: "Manthan_2106",
    url: "https://leetcode.com/u/Manthan_2106/",
  },
};

const CODING_USERNAME_RE = /^[A-Za-z0-9_-]{1,39}$/;

/**
 * Returns true only when `username` matches `^[A-Za-z0-9_-]{1,39}$`.
 */
export function isValidCodingUsername(username: string): boolean {
  return CODING_USERNAME_RE.test(username);
}

/**
 * Validates a coding platform username before using it in any upstream request or URL.
 */
export function assertValidCodingUsername(username: string, provider: string): string {
  if (!isValidCodingUsername(username)) {
    throw new Error(`Invalid ${provider} username format`);
  }
  return username;
}

export const heroScene: HeroSceneConfig = {
  statusLabel: "SYS: ONLINE",
  coreLabel: "CORE // NEURAL_MESH",
  scanLabel: "SCAN: ACTIVE",
  linkLabel: "LINK: SECURE",
};

export const heroChips: HeroChipsConfig = {
  inner: ["Python", "FastAPI", "FAISS", "LlamaIndex", "Groq"],
  outer: ["Next.js", "React", "Node.js", "Flutter", "Firebase", "Dart"],
};

// Areas of work shown around the AI Core. Edit freely (3 to 5 entries). `note` is an optional second line. To link the Research card to a paper, set `href` to its https URL (opens in a new tab).
export const heroDomains: HeroDomain[] = [
  { id: "ml", mono: "DOMAIN_01", label: "Machine Learning", icon: "brain" },
  { id: "dl", mono: "DOMAIN_02", label: "Deep Learning", icon: "network" },
  {
    id: "research",
    mono: "DOMAIN_03",
    label: "Research",
    note: "Papers on ML & DL",
    icon: "research",
    href: null,
  },
  { id: "game-theory", mono: "DOMAIN_04", label: "Game Theory", icon: "game" },
];

function getShortProjectTitle(title: string): string {
  const idx = title.indexOf(" – ");
  return idx === -1 ? title : title.slice(0, idx);
}

/**
 * Validates `heroChips` against `skills.ts` and `projects.ts` in development
 * and attaches the matching project names ("Used in: ...") for each chip.
 */
export function getResolvedHeroChips(): {
  inner: ResolvedHeroChip[];
  outer: ResolvedHeroChip[];
} {
  const knownSkills = new Set(
    skillCategories.flatMap((cat) => cat.skills.map((s) => s.toLowerCase())),
  );
  const projectUsage = new Map<string, string[]>();

  for (const project of projects) {
    const shortTitle = getShortProjectTitle(project.title);
    for (const tech of project.tech) {
      const key = tech.toLowerCase();
      knownSkills.add(key);
      const list = projectUsage.get(key) ?? [];
      if (!list.includes(shortTitle)) {
        list.push(shortTitle);
      }
      projectUsage.set(key, list);
    }
  }

  const resolveList = (names: readonly string[]): ResolvedHeroChip[] =>
    names.map((name) => {
      const key = name.toLowerCase();
      if (process.env.NODE_ENV === "development" && !knownSkills.has(key)) {
        throw new Error(
          `Invalid heroChips entry "${name}": not found in src/data/skills.ts or any project.tech in src/data/projects.ts`,
        );
      }
      return {
        name,
        usedIn: projectUsage.get(key) ?? [],
      };
    });

  return {
    inner: resolveList(heroChips.inner),
    outer: resolveList(heroChips.outer),
  };
}

function getSafeHttpsUrl(href?: string | null): string | null {
  const usable = getUsableUrl(href);
  if (!usable) return null;
  try {
    return new URL(usable).protocol === "https:" ? usable : null;
  } catch {
    return null;
  }
}

/**
 * Validates `heroDomains` in development (3–5 entries, unique IDs, non-empty labels,
 * HTTPS non-placeholder href when set) and resolves safe link URLs.
 */
export function getResolvedHeroDomains(
  domains: readonly HeroDomain[] = heroDomains,
): ResolvedHeroDomain[] {
  const isDev = process.env.NODE_ENV === "development";

  if (isDev && (domains.length < 3 || domains.length > 5)) {
    throw new Error(`heroDomains must contain between 3 and 5 entries (found ${domains.length})`);
  }

  const seenIds = new Set<string>();
  return domains.map((domain) => {
    if (isDev) {
      if (!domain.id.trim()) {
        throw new Error("heroDomains entry is missing a non-empty id");
      }
      if (seenIds.has(domain.id)) {
        throw new Error(`Duplicate heroDomains id "${domain.id}"`);
      }
      seenIds.add(domain.id);

      if (!domain.label.trim()) {
        throw new Error(`heroDomains entry "${domain.id}" has an empty label`);
      }

      if (domain.href !== undefined && domain.href !== null) {
        if (!getSafeHttpsUrl(domain.href)) {
          throw new Error(
            `Invalid heroDomains href for "${domain.id}": must be a valid non-placeholder https URL`,
          );
        }
      }
    }

    return {
      id: domain.id,
      mono: domain.mono,
      label: domain.label,
      ...(domain.note ? { note: domain.note } : {}),
      icon: domain.icon,
      href: getSafeHttpsUrl(domain.href),
    };
  });
}
