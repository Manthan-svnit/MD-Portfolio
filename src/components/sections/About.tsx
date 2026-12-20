import { AboutContent } from "@/components/ui/AboutContent";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { siteConfig } from "@/data/site";

/**
 * About section (Server Component) passing structured bio copy and quick facts
 * from site configuration into the responsive AboutContent layout.
 */
export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 overflow-x-clip py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <SectionHeading id="about-heading" title="About Me" align="center" />

        <div className="mt-10 sm:mt-14">
          <AboutContent bio={siteConfig.aboutBio} facts={siteConfig.aboutFacts} />
        </div>
      </Container>
    </section>
  );
}
