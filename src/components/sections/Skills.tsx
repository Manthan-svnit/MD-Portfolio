import { SkillsShowcase } from "@/components/skills/SkillsShowcase";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { skillCategories } from "@/data/skills";

/**
 * Skills section (Server Component) displaying an interactive HUD tech arsenal matrix.
 */
export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="scroll-mt-20 overflow-x-clip py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <p className="font-mono-tech mb-2 text-center text-xs tracking-[0.25em] text-[var(--neon)] uppercase">
          {"// TECH ARSENAL"}
        </p>

        <SectionHeading
          id="skills-heading"
          title="Skills"
          subtitle="The languages, frameworks and tools I work with."
          align="center"
        />

        <div className="mt-10 sm:mt-12">
          <SkillsShowcase categories={skillCategories} />
        </div>
      </Container>
    </section>
  );
}
