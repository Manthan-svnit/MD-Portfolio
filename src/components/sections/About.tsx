import { AboutContent, type QuickFact } from "@/components/ui/AboutContent";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { achievements, journeyItems } from "@/data/experience";
import { projects } from "@/data/projects";
import { siteConfig } from "@/data/site";

/**
 * About section (Server Component) computing quick facts from the single-source data files
 * and passing structured bio copy and facts into the responsive AboutContent layout.
 */
export function About() {
  const educationItem = journeyItems.find((item) => item.type === "education");
  const problemStat = achievements.find((item) => item.id === "problem-solving")?.stat;
  const projectCount = projects.length;

  const educationSummary = educationItem
    ? `${educationItem.title}, ${
        educationItem.organization.includes("National Institute of Technology, Surat")
          ? "NIT Surat"
          : educationItem.organization
      }`
    : "B.Tech + M.Tech in Artificial Intelligence, NIT Surat";

  const quickFacts: QuickFact[] = [
    {
      id: "education",
      icon: "graduation",
      label: "Education",
      value: educationSummary,
    },
    {
      id: "location",
      icon: "map",
      label: "Location",
      value: siteConfig.location,
    },
    {
      id: "projects",
      icon: "folder",
      label: "Projects",
      value: `${projectCount} ${projectCount === 1 ? "project" : "projects"} built`,
    },
    {
      id: "problem-solving",
      icon: "target",
      label: "Problem solving",
      value: problemStat
        ? `${problemStat.value}${problemStat.suffix} problems solved`
        : "100+ problems solved",
    },
  ];

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 overflow-x-clip py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <SectionHeading id="about-heading" title="About Me" align="center" />

        <div className="mt-10 sm:mt-14">
          <AboutContent bio={siteConfig.aboutBio} facts={quickFacts} />
        </div>
      </Container>
    </section>
  );
}
