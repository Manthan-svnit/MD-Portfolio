"use client";

import type { ContactTopic } from "@/types";

export interface TopicChipsProps {
  topics: readonly ContactTopic[];
  onSelectTopic: (starter: string) => void;
  disabled?: boolean;
}

/**
 * Non-destructive quick-start topic chips placed above the ContactForm message field.
 */
export function TopicChips({ topics, onSelectTopic, disabled = false }: TopicChipsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <span className="font-mono-tech mr-0.5 shrink-0 text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
        &gt; QUICK_TOPICS
      </span>
      {topics.map((topic) => (
        <button
          key={topic.id}
          type="button"
          disabled={disabled}
          onClick={() => onSelectTopic(topic.starter)}
          aria-label={`Start your message with: ${topic.label}`}
          className="glass glass-hover font-mono-tech inline-flex min-h-11 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-[var(--text)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--neon)] focus-visible:border-[var(--neon)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true" className="text-[var(--neon)]">
            +
          </span>
          <span>{topic.label}</span>
        </button>
      ))}
    </div>
  );
}
