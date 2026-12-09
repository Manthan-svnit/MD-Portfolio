import type { Metadata, Viewport } from "next";
import { Inter, Orbitron } from "next/font/google";
import { headers } from "next/headers";
import { StarField } from "@/components/background/StarField";
import { ViewportDebugBadge } from "@/components/dev/ViewportDebugBadge";
import { IntroLoader } from "@/components/intro/IntroLoader";
import { CustomCursor } from "@/components/layout/CustomCursor";
import { Footer } from "@/components/layout/Footer";
import { MotionProvider } from "@/components/layout/MotionProvider";
import { Navbar } from "@/components/layout/Navbar";
import { JsonLd } from "@/components/seo/JsonLd";
import { siteConfig } from "@/data/site";
import { getSiteUrl } from "@/lib/siteUrl";
import "./globals.css";

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const siteDescription =
  "Portfolio of Manthan Dhangar, B.Tech + M.Tech AI student at NIT Surat building production RAG apps, full-stack web platforms, and Flutter mobile apps.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#02040a",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: `${siteConfig.name} | ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteDescription,
  applicationName: `${siteConfig.name} Portfolio`,
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  keywords: [
    siteConfig.name,
    "AI & Full-Stack Developer",
    "NIT Surat",
    "Next.js",
    "React",
    "Python",
    "Flutter",
    "RAG",
    "LlamaIndex",
    "Firebase",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: siteConfig.name,
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteDescription,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} | ${siteConfig.tagline}`,
    description: siteDescription,
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  category: "technology",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading headers opts the layout into per-request SSR so Next.js attaches
  // the fresh Content-Security-Policy nonce from proxy.ts to scripts and styles.
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${orbitron.variable} ${inter.variable}`}
    >
      <body className="font-body min-h-dvh antialiased">
        <JsonLd />
        <MotionProvider nonce={nonce}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[var(--z-skip)] focus:inline-flex focus:min-h-11 focus:min-w-11 focus:items-center focus:rounded-md focus:border focus:border-[var(--neon)] focus:bg-[var(--bg)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--text)] focus:outline-none"
          >
            Skip to main content
          </a>
          <IntroLoader />
          <div aria-hidden="true" className="nebula" />
          <StarField />
          <Navbar />
          <main
            id="main"
            className="relative z-[var(--z-content)] min-h-dvh pt-[var(--nav-height)]"
          >
            {children}
          </main>
          <Footer />
          <CustomCursor />
          {process.env.NODE_ENV === "development" ? <ViewportDebugBadge /> : null}
        </MotionProvider>
      </body>
    </html>
  );
}
