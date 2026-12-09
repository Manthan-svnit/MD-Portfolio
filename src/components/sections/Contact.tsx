import { ContactForm } from "@/components/ui/ContactForm";
import { ContactInfoCard } from "@/components/ui/ContactInfoCard";
import { Container } from "@/components/ui/Container";
import { GlassCard } from "@/components/ui/GlassCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { siteConfig } from "@/data/site";

/**
 * Contact section (Server Component) with direct contact cards, social links,
 * and client-validated `ContactForm`.
 */
export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="scroll-mt-20 py-14 sm:py-20 md:py-28 lg:py-32"
    >
      <Container>
        <SectionHeading
          id="contact-heading"
          title="Get In Touch"
          subtitle="Have a project in mind or just want to chat? Feel free to reach out!"
          align="center"
        />

        <div className="mt-10 grid grid-cols-1 gap-6 sm:mt-14 sm:gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column: Direct Info & Socials */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="flex flex-col gap-2">
              <h3 className="font-display text-xl font-semibold text-[var(--text)] sm:text-2xl">
                Let&apos;s Connect
              </h3>
              <p className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                Reach out by phone, email, or the form to discuss projects, collaborations, or
                opportunities.
              </p>
            </div>

            <div className="flex flex-col gap-4">
              {siteConfig.showPhone ? (
                <ContactInfoCard kind="phone" label="Phone" value={siteConfig.phone} />
              ) : null}
              <ContactInfoCard kind="email" label="Email" value={siteConfig.email} />
            </div>

            <p className="text-sm text-[var(--text-muted)]">Based in {siteConfig.location}</p>

            <div className="flex flex-col gap-3">
              <p className="font-display text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                Connect with me
              </p>
              <SocialLinks />
            </div>
          </div>

          {/* Right Column: Contact Form Card */}
          <div className="lg:col-span-7">
            <div aria-labelledby="contact-form-heading">
              <GlassCard
                as="div"
                hoverGlow={false}
                animate={false}
                className="hud-corners p-4 sm:p-6 md:p-8"
              >
                <h3 id="contact-form-heading" className="sr-only">
                  Contact form
                </h3>
                <ContactForm contactEmail={siteConfig.email} />
              </GlassCard>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
