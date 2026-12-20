import { Code2, Layers, Wrench } from "lucide-react";
import { SkillsShowcase } from "@/components/skills/SkillsShowcase";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TechChip } from "@/components/ui/TechChip";
import { skillCategories } from "@/data/skills";
import type { SkillIconKey } from "@/types";

function renderCompactCategoryIcon(icon: SkillIconKey) {
  switch (icon) {
    case "code":
      return <Code2 className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />;
    case "layers":
      return <Layers className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />;
    case "wrench":
      return <Wrench className="h-3.5 w-3.5 shrink-0 text-[var(--neon)]" aria-hidden="true" />;
  }
}

function toHeadingId(category: string): string {
  return `skills-cat-${category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

/**
 * Skills section (Server Component) displaying compact flat category groups below md
 * and the interactive HUD tech arsenal matrix from md up.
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

        {/* Compact flat category groups below md (Option B: single compact column) */}
        <div className="mt-7 flex flex-col gap-4 md:hidden">
          {skillCategories.map((cat, idx) => {
            const headingId = toHeadingId(cat.category);
            const isLast = idx === skillCategories.length - 1;

            return (
              <section
                key={cat.category}
                aria-labelledby={headingId}
                className={isLast ? undefined : "border-b border-[var(--border)] pb-3.5"}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {renderCompactCategoryIcon(cat.icon)}
                    <h3
                      id={headingId}
                      className="font-display text-[13px] leading-tight font-semibold tracking-wider text-[var(--text)] uppercase"
                    >
                      {cat.category}
                    </h3>
                  </div>
                  <span
                    aria-label={`${cat.skills.length} skills`}
                    className="font-mono-tech shrink-0 rounded-full border border-[var(--border-strong)] bg-[var(--neon-soft)] px-1.5 py-0.5 text-[11px] leading-none font-semibold text-[var(--neon)]"
                  >
                    {cat.skills.length}
                  </span>
                </div>

                <ul aria-label={`${cat.category} skills`} className="mt-2.5 flex flex-wrap gap-1.5">
                  {cat.skills.map((skill) => (
                    <TechChip key={skill} as="li" size="sm" label={skill} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        {/* Full interactive HUD matrix from md up */}
        <div className="mt-10 hidden sm:mt-12 md:block">
          <SkillsShowcase categories={skillCategories} />
        </div>
      </Container>
    </section>
  );
}
