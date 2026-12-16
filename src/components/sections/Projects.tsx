import { ArrowRight } from "lucide-react";
import { ProjectShowcase } from "@/components/projects/ProjectShowcase";
import { Container } from "@/components/ui/Container";
import { NeonButton } from "@/components/ui/NeonButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { projects } from "@/data/projects";
import { getProjectImages } from "@/lib/projectMedia";

/**
 * Home Projects section (Server Component) rendering the featured projects
 * as alternating device-framed showcase rows with a data-driven link to `/projects`.
 */
export function Projects() {
  const featuredProjects = projects.filter((project) => project.featured);
  const featuredCount = featuredProjects.length;
  const totalCount = projects.length;
  const hasMore = totalCount > featuredCount;

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="scroll-mt-20 overflow-x-clip py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <p className="font-mono-tech mb-2 text-center text-xs tracking-[0.25em] text-[var(--neon)] uppercase">
          {"// SELECTED WORK"}
        </p>

        <SectionHeading
          id="projects-heading"
          title="Projects"
          subtitle="A few things I've built: AI apps, full-stack platforms and a mobile app."
          align="center"
        />

        <div className="mt-14 flex flex-col gap-16 lg:mt-20 lg:gap-24">
          {featuredProjects.map((project, index) => (
            <div key={project.id} id={`project-${project.slug}`} className="scroll-mt-24">
              <ProjectShowcase project={project} images={getProjectImages(project)} index={index} />
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-center gap-3 text-center lg:mt-20">
          <NeonButton
            href="/projects"
            variant="outline"
            size="lg"
            iconRight={<ArrowRight className="h-4 w-4" />}
          >
            {hasMore ? "View More Projects" : "Browse All Projects"}
          </NeonButton>
          {hasMore ? (
            <p className="text-sm text-[var(--text-muted)]">
              Showing {featuredCount} of {totalCount} projects
            </p>
          ) : null}
        </div>
      </Container>
    </section>
  );
}
