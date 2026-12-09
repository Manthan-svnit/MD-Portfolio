import type { Achievement, JourneyItem } from "@/types";

export const journeyItems: JourneyItem[] = [
  {
    id: "gdg-nit-surat",
    type: "position",
    title: "Junior Developer (Technical Expertise)",
    organization: "Google Developer Group (GDG), NIT Surat",
    location: "NIT Surat",
    period: "Oct 2025 – Present",
    startDate: "2025-10",
    current: true,
    focus: "Technical Expertise",
    focusIcon: "code",
  },
  {
    id: "acm-nit-surat",
    type: "position",
    title: "Executive (Organizing Tech Events)",
    organization: "Association for Computing Machinery (ACM), NIT Surat",
    location: "NIT Surat",
    period: "Sept 2025 – Present",
    startDate: "2025-09",
    current: true,
    focus: "Organizing Tech Events",
    focusIcon: "events",
  },
  {
    id: "cev-nit-surat",
    type: "position",
    title: "Executive (Organizing Tech Bootcamps)",
    organization: "Cutting Edge Visionaries (CEV), NIT Surat",
    location: "NIT Surat",
    period: "Aug 2025 – Present",
    startDate: "2025-08",
    current: true,
    focus: "Organizing Tech Bootcamps",
    focusIcon: "bootcamp",
  },
  {
    id: "nit-surat-ai",
    type: "education",
    title: "B.Tech + M.Tech in Artificial Intelligence",
    organization: "National Institute of Technology, Surat",
    location: "Surat, Gujarat",
    period: "2024 – Present",
    startDate: "2024",
    current: true,
    gpa: "CGPA 7.3 (Current)",
    coursework: [
      "Data Structures",
      "Design and Analysis of Algorithms",
      "DBMS",
      "Computer Organization",
      "Discrete Mathematics",
      "Linear Algebra",
    ],
  },
];

/**
 * Returns journey items sorted newest to oldest by ISO startDate.
 */
export function getSortedJourneyItems(): JourneyItem[] {
  return [...journeyItems].sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export const achievements: Achievement[] = [
  {
    id: "hackathon-winner",
    title: "Hackathon Winner",
    badge: "3rd Prize",
    highlight: true,
    icon: "trophy",
    description:
      "Secured 3rd Prize at the PowerMind hackathon for building ChatPDF, an AI-powered document assistant built with LlamaIndex, FAISS and Groq.",
    tech: ["LlamaIndex", "FAISS", "Groq"],
  },
  {
    id: "hackathon-participations",
    title: "Hackathon Participations",
    icon: "flag",
    description: "",
    items: [
      {
        label: "Daiict - Hackout",
        url: "https://drive.google.com/file/d/1D7OJp1v6Ci_DhIPNwRB8Hry5wfwxrDxo/view",
        urlLabel: "View certificate",
      },
      { label: "Odoo X GCET" },
      { label: "Hack The Tank - SVNIT" },
    ],
  },
  {
    id: "competitive-programming",
    title: "Competitive Programming",
    icon: "code",
    description: "Active on Codeforces and LeetCode.",
    links: [
      { label: "Codeforces", url: null }, // TODO: add profile URL
      { label: "LeetCode", url: null }, // TODO: add profile URL
    ],
  },
  {
    id: "problem-solving",
    title: "Problem Solving",
    icon: "target",
    description:
      "Solved across coding platforms with a strong grasp of Data Structures and Algorithms.",
    stat: {
      value: 100,
      suffix: "+",
      label: "algorithmic problems solved",
    },
  },
];
