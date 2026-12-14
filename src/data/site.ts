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
    { label: "About", href: "#about" },
    { label: "Journey", href: "#journey" },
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
