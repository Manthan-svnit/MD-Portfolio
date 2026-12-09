import type { Project } from "@/types";

export const projects: Project[] = [
  {
    id: "chatpdf",
    slug: "chatpdf",
    title: "ChatPDF – AI-Powered Document Assistant",
    category: "AI",
    icon: "file-text",
    badge: "3rd Prize · PowerMind Hackathon",
    description:
      "Production-ready RAG app with a split-view PDF viewer, clickable source citations, and sub-second context generation powered by Groq (LLaMA 3.3 70B).",
    highlights: [
      "Split-view PDF viewer with clickable citations routing to exact source pages.",
      "Per-user data isolation using MongoDB and Supabase secured via JWT.",
      "Groq (LLaMA 3.3 70B) for sub-second context generation.",
    ],
    tech: ["FastAPI", "Next.js", "LlamaIndex", "FAISS", "MongoDB", "Groq"],
    githubUrl: "https://github.com/Powermind-Hackathon/ps2_choki-choki",
    liveUrl: null,
    featured: true,
  },
  {
    id: "nova",
    slug: "nova",
    title: "Nova – Expense & Budget Tracker",
    category: "Mobile",
    icon: "smartphone",
    description:
      "Cross-platform expense and budget tracker that auto-categorizes bank transactions via a background SMS parser, reducing manual entry by 90%.",
    highlights: [
      "Background SMS parser auto-categorizes bank transactions (90% less manual entry).",
      "Biometric fingerprint auth for secure account access.",
      "Weekly and monthly analytics graphs powered by fl_chart.",
      "Firestore real-time sync and Firebase Auth with Google Sign-In.",
    ],
    tech: ["Flutter", "Dart", "Firebase", "Google Sign-In"],
    githubUrl: "https://github.com/Nisargvghl27/Nova",
    liveUrl: null,
    featured: true,
  },
  {
    id: "basho-by-shivangi",
    slug: "basho-by-shivangi",
    title: "Basho by Shivangi – E-commerce Pottery Platform",
    category: "Web",
    icon: "shopping-bag",
    description:
      "D2C pottery e-commerce platform featuring product catalog, Razorpay checkout, transactional emails, and an analytics admin panel with 91% Lighthouse performance.",
    highlights: [
      "D2C platform with catalog and checkout flow.",
      "Razorpay payments and Resend order emails.",
      "Admin panel with Recharts for inventory, workshop bookings, and sales analytics.",
      "91% Lighthouse performance score.",
    ],
    tech: ["Next.js", "Firebase", "Razorpay", "Tailwind CSS", "Framer Motion"],
    githubUrl: "https://github.com/nisargvghl27/Basho-By-Shivangi",
    liveUrl: null,
    featured: true,
  },
  {
    id: "testimonial-studio",
    slug: "testimonial-studio",
    title: "Testimonial Studio – AI Video Platform",
    category: "AI",
    icon: "video",
    description:
      "AI-hosted video testimonial studio combining Gemini dynamic questions, Deepgram live transcription, and a Groq + FFmpeg pipeline to generate social-media reels.",
    highlights: [
      "AI host with Gemini for dynamic questions and Deepgram for live transcription.",
      "Groq LLaMA 3 + FFmpeg pipeline generating social-media reels.",
      "Custom MediaRecorder engine capturing user video and a synchronized AI avatar.",
    ],
    tech: ["Next.js", "Gemini API", "Deepgram", "FFmpeg", "Cloudinary", "Groq"],
    githubUrl: "https://github.com/TechUp-Labs/htt_Hackstreet_Boys",
    liveUrl: null,
    featured: true,
  },
];
