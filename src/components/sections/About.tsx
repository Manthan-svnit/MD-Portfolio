import fs from "node:fs";
import path from "node:path";
import { AboutContent, type QuickFact } from "@/components/ui/AboutContent";
import { AboutVisual } from "@/components/ui/AboutVisual";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { achievements, journeyItems } from "@/data/experience";
import { projects } from "@/data/projects";
import { siteConfig } from "@/data/site";

/**
 * About section (Server Component) checking for `public/images/profile.webp`
 * at build/request time and computing quick facts from the single-source data files.
 */
export function About() {
  let hasPhoto = false;
  try {
    hasPhoto = fs.existsSync(path.join(process.cwd(), "public/images/profile.webp"));
  } catch {
    hasPhoto = false;
  }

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

        <div className="mt-10 grid grid-cols-1 items-center gap-8 sm:mt-14 sm:gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="flex justify-center lg:col-span-5">
            <AboutVisual
              hasPhoto={hasPhoto}
              initials={siteConfig.initials}
              isDev={process.env.NODE_ENV === "development"}
            />
          </div>

          <div className="lg:col-span-7">
            <AboutContent bio={siteConfig.aboutBio} facts={quickFacts} />
          </div>
        </div>
      </Container>
    </section>
  );
}
