"use client";

import { useCallback, useState } from "react";
import { ContactForm } from "@/components/ui/ContactForm";
import type { ContactChannel, ContactFormStatus, ContactSceneConfig, ContactTopic } from "@/types";
import { OpenChannelScene } from "./OpenChannelScene";
import { SignalInfoPanel } from "./SignalInfoPanel";
import { TransmitConsole } from "./TransmitConsole";

export interface ContactStageProps {
  channels: readonly ContactChannel[];
  sceneConfig: ContactSceneConfig;
  topics: readonly ContactTopic[];
  email: string;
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
    <div className="relative mt-6 sm:mt-8">
      {/* Subtle radial-masked grid backdrop behind the whole stage */}
      <div
        aria-hidden="true"
        className="contact-stage-grid bg-grid pointer-events-none absolute -inset-4 -z-10 sm:-inset-6"
      />

      {/* Outer HUD corner brackets */}
      <div className="contact-stage-brackets relative rounded-[var(--radius-card)] p-2 sm:p-4 lg:p-5">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Left Column (5/12): Signal Info Panel above sticky Open Channel Beacon */}
          <div className="contact-left-sticky flex flex-col items-center gap-4 lg:col-span-5 lg:items-stretch">
            <div className="w-full">
              <SignalInfoPanel
                location={location}
                timezone={sceneConfig.timezone}
                timezoneLabel={sceneConfig.timezoneLabel}
                email={email}
              />
            </div>

            <OpenChannelScene
              channels={channels}
              sceneConfig={sceneConfig}
              location={location}
              status={status}
              strength={strength}
            />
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
