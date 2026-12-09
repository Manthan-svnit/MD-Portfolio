import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillCard } from "@/components/ui/SkillCard";
import { skillCategories } from "@/data/skills";

/**
 * Skills section (Server Component) displaying the three resume skill categories.
 */
export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="scroll-mt-20 py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <SectionHeading
          id="skills-heading"
          title="Skills"
          subtitle="The languages, frameworks and tools I work with."
          align="center"
        />

        <div className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {skillCategories.map((category, index) => (
            <SkillCard
              key={category.category}
              category={category}
              index={index}
              className={index === 2 ? "md:col-span-2 lg:col-span-1" : undefined}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
