import type { SiteConfig } from "@/types";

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
    { label: "Journey", href: "#journey" },
    { label: "Projects", href: "#projects" },
    { label: "About", href: "#about" },
    { label: "Skills", href: "#skills" },
    { label: "Contact", href: "#contact" },
  ],
  aboutBio: [
    "I am pursuing a B.Tech + M.Tech in Artificial Intelligence at the National Institute of Technology, Surat. I build production-ready RAG applications, full-stack web platforms, and cross-platform Flutter apps.",
    "Beyond development, I secured 3rd prize at a hackathon for building ChatPDF and actively practice competitive programming on Codeforces and LeetCode, with over 100 algorithmic problems solved.",
  ],
};
