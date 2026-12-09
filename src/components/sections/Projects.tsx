import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { NeonButton } from "@/components/ui/NeonButton";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { projects } from "@/data/projects";

/**
 * Home Projects section (Server Component) rendering the featured projects
 * in a 2x2 grid with a data-driven link to the `/projects` archive.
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
      className="scroll-mt-20 py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <SectionHeading
          id="projects-heading"
          title="Projects"
          subtitle="A few things I've built: AI apps, full-stack platforms and a mobile app."
          align="center"
        />

        <div className="mt-10 flex flex-col items-start sm:mt-14">
          <h3 className="font-display text-glow font-bold text-[var(--text)]">Featured Projects</h3>
          <span aria-hidden="true" className="neon-underline mt-3" />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {featuredProjects.map((project, index) => (
            <ProjectCard key={project.id} project={project} index={index} priority={index < 2} />
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-3 text-center">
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
