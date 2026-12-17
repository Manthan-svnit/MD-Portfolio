import { BootLines } from "@/components/contact/BootLines";
import { ContactStage } from "@/components/contact/ContactStage";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { contactScene, getContactChannels, siteConfig } from "@/data/site";

/**
 * Contact section (Server Component) featuring the Open Channel uplink beacon,
 * derived contact channel links, Signal Info panel, and Transmit Console form.
 */
export function Contact() {
  const channels = getContactChannels();

  return (
    <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-20 py-24 md:py-32">
      <Container>
        <p
          aria-hidden="true"
          className="font-mono-tech mb-3 text-center text-xs font-semibold tracking-[0.22em] text-[var(--neon)] uppercase"
        >
          {"// OPEN CHANNEL"}
        </p>

        <SectionHeading
          id="contact-heading"
          title="Get In Touch"
          subtitle="Have a project in mind or just want to chat? Feel free to reach out!"
          align="center"
        />

        <BootLines statusLabel={contactScene.statusLabel} className="mt-6 text-center lg:hidden" />

        <ContactStage
          channels={channels}
          sceneConfig={contactScene}
          topics={contactScene.topics}
          email={siteConfig.email}
          phone={siteConfig.phone}
          showPhone={siteConfig.showPhone}
          location={siteConfig.location}
        />
      </Container>
    </section>
  );
}
