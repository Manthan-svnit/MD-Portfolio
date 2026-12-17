"use client";

import { useCallback, useState } from "react";
import { ContactForm } from "@/components/ui/ContactForm";
import type { ContactChannel, ContactFormStatus, ContactSceneConfig, ContactTopic } from "@/types";
import { BootLines } from "./BootLines";
import { OpenChannelScene } from "./OpenChannelScene";
import { SignalInfoPanel } from "./SignalInfoPanel";
import { TransmitConsole } from "./TransmitConsole";

export interface ContactStageProps {
  channels: readonly ContactChannel[];
  sceneConfig: ContactSceneConfig;
  topics: readonly ContactTopic[];
  email: string;
  phone: string;
  showPhone: boolean;
  location: string;
}

/**
 * Interactive 2-column Contact stage coordinating form status and link strength
 * between the OpenChannelScene beacon and TransmitConsole without re-renders on keystrokes.
 */
export function ContactStage({
  channels,
  sceneConfig,
  topics,
  email,
  phone,
  showPhone,
  location,
}: ContactStageProps) {
  const [status, setStatus] = useState<ContactFormStatus>("idle");
  const [strength, setStrength] = useState<0 | 1 | 2 | 3 | 4>(0);

  const handleStatusChange = useCallback((next: ContactFormStatus) => {
    setStatus((prev) => (prev === next ? prev : next));
  }, []);

  const handleStrengthChange = useCallback((next: 0 | 1 | 2 | 3 | 4) => {
    setStrength((prev) => (prev === next ? prev : next));
  }, []);

  return (
    <div className="relative mt-8 sm:mt-12">
      {/* Subtle radial-masked grid backdrop behind the whole stage */}
      <div
        aria-hidden="true"
        className="contact-stage-grid bg-grid pointer-events-none absolute -inset-4 -z-10 sm:-inset-6"
      />

      {/* Outer HUD corner brackets */}
      <div className="contact-stage-brackets relative rounded-[var(--radius-card)] p-2 sm:p-4 lg:p-5">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Left Column (5/12): Beacon -> Boot Lines (lg+) -> Signal Info Panel */}
          <div className="flex flex-col items-center gap-6 lg:sticky lg:top-24 lg:col-span-5 lg:items-stretch">
            <OpenChannelScene
              channels={channels}
              sceneConfig={sceneConfig}
              location={location}
              status={status}
              strength={strength}
            />

            <BootLines statusLabel={sceneConfig.statusLabel} className="hidden lg:block" />

            <div className="w-full">
              <SignalInfoPanel
                location={location}
                timezone={sceneConfig.timezone}
                timezoneLabel={sceneConfig.timezoneLabel}
                email={email}
                phone={phone}
                showPhone={showPhone}
              />
            </div>
          </div>

          {/* Right Column (7/12): Transmit Console wrapping ContactForm */}
          <div className="lg:col-span-7" aria-labelledby="contact-form-heading">
            <TransmitConsole status={status} strength={strength}>
              <ContactForm
                contactEmail={email}
                topics={topics}
                onStatusChange={handleStatusChange}
                onStrengthChange={handleStrengthChange}
              />
            </TransmitConsole>
          </div>
        </div>
      </div>
    </div>
  );
}
