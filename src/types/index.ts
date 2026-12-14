export interface SocialLink {
  label: string;
  url: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export type BioSegment = string | { highlight: string };
export type BioParagraph = BioSegment[];

export interface SiteConfig {
  name: string;
  initials: string;
  tagline: string;
  introLine: string;
  email: string;
  phone: string;
  showPhone: boolean;
  location: string;
  socials: SocialLink[];
  resumePath: string;
  navLinks: NavLink[];
  aboutBio: BioParagraph[];
}

export type ProjectCategory = "AI" | "Web" | "Mobile";

export type ProjectIconKey = "file-text" | "smartphone" | "shopping-bag" | "video" | "brain";

export interface ProjectImage {
  src: string;
  alt: string;
  caption?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  category: ProjectCategory;
  icon: ProjectIconKey;
  device: "laptop" | "phone";
  badge?: string;
  description: string;
  highlights: string[];
  tech: string[];
  imageAlts?: string[];
  metric?: {
    value: string;
    label: string;
  };
  githubUrl: string | null;
  liveUrl: string | null;
  featured: boolean;
}

export type SkillIconKey = "code" | "layers" | "wrench";

export interface SkillCategory {
  category: string;
  icon: SkillIconKey;
  skills: string[];
}

export type JourneyFocusIcon = "code" | "events" | "bootcamp";

export interface JourneyItem {
  id: string;
  type: "position" | "education";
  title: string;
  organization: string;
  location: string;
  period: string;
  startDate: string;
  current: boolean;
  focus?: string;
  focusIcon?: JourneyFocusIcon;
  gpa?: string;
  coursework?: string[];
}

export type AchievementIconKey = "trophy" | "flag" | "code" | "target";

export interface AchievementLink {
  label: string;
  url: string | null;
}

export interface AchievementItem {
  label: string;
  url?: string | null;
  urlLabel?: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: AchievementIconKey;
  badge?: string;
  highlight?: boolean;
  tech?: string[];
  items?: AchievementItem[];
  links?: AchievementLink[];
  stat?: {
    value: number;
    suffix: string;
    label: string;
  };
}

export type ContactFieldName = "name" | "email" | "message";

/**
 * API contract for POST /api/contact (implemented in Step 10):
 * - 200: { ok: true }
 * - 400: { ok: false, code: "validation" | "captcha", message?: string, errors?: Partial<Record<ContactFieldName, string>> }
 * - 429: { ok: false, code: "rate_limited", retryAfterSeconds?: number, message?: string } + Retry-After header
 * - 500: { ok: false, code: "server", message?: string }
 * - 501: { ok: false, code: "disabled", message?: string }
 */
export type ContactApiResponse =
  | { ok: true }
  | {
      ok: false;
      code: "validation" | "rate_limited" | "captcha" | "server" | "disabled";
      message?: string;
      errors?: Partial<Record<ContactFieldName, string>>;
      retryAfterSeconds?: number;
    };
