import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { GithubCard, GithubCardSkeleton } from "./GithubCard";
import { LeadershipCard } from "./LeadershipCard";
import { LeetCodeCard, LeetCodeCardSkeleton } from "./LeetCodeCard";

/**
 * Experience section featuring Leadership and live-tracked Algorithmic Metrics.
 */
export function Experience() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="scroll-mt-20 py-24 md:py-32"
    >
      <Container>
        <SectionHeading
          id="experience-heading"
          title="Experience"
          subtitle="Leadership and problem-solving, tracked live."
        />

        <div className="mt-12 space-y-12 sm:mt-16 sm:space-y-14">
          <div>
            <h3 className="font-mono-tech mb-5 text-xs font-semibold tracking-[0.18em] text-[var(--neon)] uppercase sm:text-sm">
              <span aria-hidden="true">&gt; </span>
              LEADERSHIP
            </h3>
            <LeadershipCard />
          </div>

          <div>
            <h3 className="font-mono-tech mb-5 text-xs font-semibold tracking-[0.18em] text-[var(--neon)] uppercase sm:text-sm">
              <span aria-hidden="true">&gt; </span>
              ALGORITHMIC_METRICS
            </h3>
            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
              <div className="lg:col-span-4">
                <Suspense fallback={<LeetCodeCardSkeleton />}>
                  <LeetCodeCard />
                </Suspense>
              </div>
              <div className="lg:col-span-8">
                <Suspense fallback={<GithubCardSkeleton />}>
                  <GithubCard />
                </Suspense>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
