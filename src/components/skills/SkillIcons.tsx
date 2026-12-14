import { Terminal } from "lucide-react";

export interface SkillIconProps {
  name: string;
  className?: string;
}

/**
 * Renders a crisp inline vector icon for each skill in `src/data/skills.ts`
 * using `currentColor` so every tile adapts cleanly to theme tokens and forced-colors.
 */
export function SkillIcon({ name, className = "h-[18px] w-[18px]" }: SkillIconProps) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "Python":
      return (
        <svg {...common}>
          <path d="M12 3c-2.8 0-4.5 1.2-4.5 3.3V9h4.8v1H6.2C4.3 10 3 11.4 3 14c0 2.5 1.2 4 3.2 4h1.6v-2.2c0-1.9 1.3-3.2 3.3-3.2h4.6c1.5 0 2.6-1.1 2.6-2.7V6.3C18.3 4.2 16 3 12 3Z" />
          <path d="M12 21c2.8 0 4.5-1.2 4.5-3.3V15h-4.8v-1h6.1c1.9 0 3.2-1.4 3.2-4 0-2.5-1.2-4-3.2-4h-1.6v2.2c0 1.9-1.3 3.2-3.3 3.2H8.3c-1.5 0-2.6 1.1-2.6 2.7v3.6C5.7 19.8 8 21 12 21Z" />
          <circle cx="9.8" cy="6.1" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="14.2" cy="17.9" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      );

    case "C/C++":
      return (
        <svg {...common}>
          <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" />
          <path d="M11.5 9.3a3.3 3.3 0 1 0 0 5.4" />
          <path d="M14.8 12h3.4M16.5 10.3v3.4" />
        </svg>
      );

    case "SQL":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5.5" rx="7" ry="2.8" />
          <path d="M5 5.5v6.5c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V5.5" />
          <path d="M5 12v6.5c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V12" />
        </svg>
      );

    case "JavaScript":
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
          <path d="M10.5 9.5v5.2a1.8 1.8 0 0 1-3.1 1.2" />
          <path d="M16.8 10.4c-.4-.6-1-.9-1.8-.9-1 0-1.7.5-1.7 1.3 0 .9.8 1.2 1.9 1.5 1.1.3 1.8.7 1.8 1.7 0 1-.8 1.7-2 1.7-.9 0-1.7-.3-2.2-1" />
        </svg>
      );

    case "HTML5/CSS3":
      return (
        <svg {...common}>
          <path d="m4.5 3.5 1.4 15L12 20.5l6.1-2 1.4-15H4.5Z" />
          <path d="M8.5 8.5 6.8 12l1.7 3.5" />
          <path d="m15.5 8.5 1.7 3.5-1.7 3.5" />
          <path d="m13 8-2 8" />
        </svg>
      );

    case "Dart":
      return (
        <svg {...common}>
          <path d="M5 8.5 13.5 3l6.5 6.5V16l-3.5 3.5H9L3.5 14V9.5L5 8.5Z" />
          <path d="M5.5 8.5H14l5.5 5.5" />
          <path d="M14 3v5.5L9 19.5" />
        </svg>
      );

    case "Next.js":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 15.5v-7l8.5 10.8" />
          <path d="M15 8.5v4.2" />
        </svg>
      );

    case "React":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
          <ellipse cx="12" cy="12" rx="9" ry="3.6" />
          <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
        </svg>
      );

    case "Node.js":
      return (
        <svg {...common}>
          <path d="M12 2.8 19.8 7.3v9.4L12 21.2l-7.8-4.5V7.3L12 2.8Z" />
          <path d="M9.5 14.8V9.2l5 5.6V9.2" />
        </svg>
      );

    case "Express":
      return (
        <svg {...common}>
          <path d="M4 9.5h6.5M4 12h5.2M4 14.5h6.5" />
          <path d="m13.5 9.5 6.5 5M20 9.5l-6.5 5" />
        </svg>
      );

    case "Firebase":
      return (
        <svg {...common}>
          <path d="m5.5 17.5 2.1-13a.6.6 0 0 1 1.1-.2l2.9 5.2" />
          <path d="m5.5 17.5 7.4-11.2a.6.6 0 0 1 1 .1l1.7 3.5" />
          <path d="m17.5 7.5 1 10-6.5 3.6-6.5-3.6 12-10Z" />
        </svg>
      );

    case "NumPy":
      return (
        <svg {...common}>
          <path d="M12 3 19.5 7.3v9.4L12 21l-7.5-4.3V7.3L12 3Z" />
          <path d="M4.5 7.3 12 11.6l7.5-4.3" />
          <path d="M12 11.6V21" />
          <path d="M8 14.8v-4l3 3.2v-4" />
        </svg>
      );

    case "Pandas":
      return (
        <svg {...common}>
          <rect x="6.5" y="4" width="2.4" height="6.2" rx="0.8" />
          <rect x="6.5" y="13.2" width="2.4" height="6.8" rx="0.8" />
          <rect x="10.8" y="3" width="2.4" height="14" rx="0.8" />
          <rect x="15.1" y="7" width="2.4" height="14" rx="0.8" />
        </svg>
      );

    case "Matplotlib":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 12 17.2 6.8" />
          <path d="M12 12H20.5" />
          <path d="M12 12 7.5 17.8" />
          <circle cx="12" cy="12" r="4" strokeDasharray="2 2" />
        </svg>
      );

    case "Scikit-Learn":
      return (
        <svg {...common}>
          <path d="M4 16.5c3.5-7 6-9.5 10.5-9.5 2.4 0 4 .9 5.5 2.5" />
          <circle cx="6.5" cy="9" r="1.4" />
          <circle cx="12" cy="15.5" r="1.4" />
          <circle cx="17.5" cy="14" r="1.4" />
        </svg>
      );

    case "Git":
      return (
        <svg {...common}>
          <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" transform="rotate(45 12 12)" />
          <circle cx="12" cy="8.2" r="1.3" />
          <circle cx="12" cy="15.8" r="1.3" />
          <circle cx="15.5" cy="12" r="1.3" />
          <path d="M12 9.5v5M12.9 10.2l1.8 1.2" />
        </svg>
      );

    case "GitHub":
      return (
        <svg {...common}>
          <path d="M15 21v-3.2a3.3 3.3 0 0 0-.9-2.5c3-.3 6.2-1.5 6.2-6.7a5.2 5.2 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.5s-1.1-.4-3.7 1.3a12.8 12.8 0 0 0-6.6 0C6 1.1 4.9 1.5 4.9 1.5a4.8 4.8 0 0 0-.1 3.5 5.2 5.2 0 0 0-1.4 3.6c0 5.2 3.2 6.4 6.2 6.7a3.3 3.3 0 0 0-.9 2.5V21" />
          <path d="M9 18.2c-4 1.3-4-1.8-5.5-2.2" />
        </svg>
      );

    case "Vercel":
      return (
        <svg {...common}>
          <path d="M12 4.5 20.5 19H3.5L12 4.5Z" />
        </svg>
      );

    case "Render":
      return (
        <svg {...common}>
          <path d="M6.5 19V5.5h6.3a4.3 4.3 0 0 1 0 8.6H6.5" />
          <path d="m12.5 14.1 5 4.9" />
          <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );

    default:
      return <Terminal className={className} aria-hidden="true" />;
  }
}
