export interface SocialLink {
  label: string;
  url: string;
}

export interface CodingProfileConfig {
  username: string;
  url: string;
}

export interface CodingConfig {
  github: CodingProfileConfig;
  leetcode: CodingProfileConfig;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface BioSegmentHighlight {
  highlight: string;
}

export type BioSegment = string | { highlight: string };
export type BioParagraph = BioSegment[];

export interface HeroSceneConfig {
  statusLabel: string;
  coreLabel: string;
  scanLabel: string;
  linkLabel: string;
}

export interface HeroChipsConfig {
  inner: readonly string[];
  outer: readonly string[];
}

export interface ResolvedHeroChip {
  name: string;
  usedIn: string[];
}

export type HeroDomainIconKey = "brain" | "network" | "research" | "game";

export interface HeroDomain {
  id: string;
  mono: string;
  label: string;
  note?: string;
  icon: HeroDomainIconKey;
  href?: string | null;
}

export interface ResolvedHeroDomain {
  id: string;
  mono: string;
  label: string;
  note?: string;
  icon: HeroDomainIconKey;
  href: string | null;
}

export type QuickFactIcon = "graduation" | "map" | "research" | "collab";

export interface QuickFact {
  id: string;
  icon: QuickFactIcon;
  label: string;
  value: string;
}

export interface SiteConfig {
  name: string;
  initials: string;
  tagline: string;
  introLine: string;
  email: string;
  location: string;
  socials: SocialLink[];
  resumePath: string;
  navLinks: NavLink[];
  aboutBio: BioParagraph[];
  aboutFacts: QuickFact[];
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

export interface ContactTopic {
  id: string;
  label: string;
  starter: string;
}

export interface ContactSceneConfig {
  statusLabel: string;
  secondaryLabel: string;
  timezone: string;
  timezoneLabel: string;
  topics: readonly ContactTopic[];
}

export type ContactChannelIcon = "email" | "github" | "linkedin" | "leetcode";

export interface ContactChannel {
  id: ContactChannelIcon;
  label: string;
  href: string;
  external: boolean;
  icon: ContactChannelIcon;
  handle?: string;
}

export type ContactFormStatus =
  "idle" | "verifying" | "submitting" | "success" | "error" | "rate_limited";

export type ContactFieldName = "name" | "email" | "message";

export type LeadershipIconKey = "bot" | "code" | "events" | "bootcamp";

export interface LeadershipItem {
  id: string;
  role: string;
  committee: string;
  event: string;
  institution: string;
  period: string;
  summary: string;
  icon: LeadershipIconKey;
}

export interface LeetCodeStats {
  total: number;
  easy: number;
  medium: number;
  hard: number;
  totals: {
    easy: number;
    medium: number;
    hard: number;
  } | null;
  ranking: number | null;
  contest: {
    rating: number;
    attended: number;
  } | null;
  fetchedAt: string;
}

export interface GitHubContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GitHubStats {
  weeks: GitHubContributionDay[][];
  total: number;
  currentStreak: number;
  longestStreak: number;
  publicRepos: number;
  followers: number;
  fetchedAt: string;
}

export type StatsSourceStatus = "LIVE" | "CACHED" | "SNAPSHOT" | "UNAVAILABLE";

export interface StatsLoadResult<T> {
  status: StatsSourceStatus;
  data: T | null;
  updatedAt: string | null;
}

export interface CodingStatsSnapshot {
  capturedAt: string | null;
  github: GitHubStats | null;
  leetcode: LeetCodeStats | null;
}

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
