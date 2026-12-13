import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { ProjectsExplorer } from "@/components/sections/ProjectsExplorer";
import { Container } from "@/components/ui/Container";
import { NeonButton } from "@/components/ui/NeonButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { projects } from "@/data/projects";
import { getProjectImages } from "@/lib/projectMedia";
import type { ProjectImage } from "@/types";

const projectsDescription =
  "Explore AI RAG assistants, full-stack web platforms, and Flutter mobile apps engineered by Manthan Dhangar: ChatPDF, Nova, Basho by Shivangi, Testimonial Studio.";

export const metadata: Metadata = {
  title: "Projects",
  description: projectsDescription,
  alternates: {
    canonical: "/projects",
  },
  openGraph: {
    type: "website",
    title: "Projects | Manthan Dhangar",
    description: projectsDescription,
    url: "/projects",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Projects | Manthan Dhangar",
    description: projectsDescription,
    images: ["/twitter-image"],
  },
};

/**
 * Full projects archive page (Server Component).
 */
export default function ProjectsPage() {
  const imagesBySlug: Record<string, ProjectImage[]> = {};
  for (const project of projects) {
    imagesBySlug[project.slug] = getProjectImages(project);
  }

  return (
    <section
      aria-labelledby="all-projects-heading"
      className="overflow-x-clip py-12 sm:py-16 md:py-24"
    >
      <Container>
        <NeonButton
          href="/"
          variant="ghost"
          size="sm"
          icon={<ArrowLeft className="h-4 w-4" />}
          className="mb-6"
        >
          Back to home
        </NeonButton>

        <SectionHeading
          id="all-projects-heading"
          as="h1"
          align="left"
          title="All Projects"
          subtitle="AI document assistants, full-stack web platforms, and mobile engineering projects."
        />

        <ProjectsExplorer projects={projects} imagesBySlug={imagesBySlug} />
      </Container>
    </section>
  );
}
