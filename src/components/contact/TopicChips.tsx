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
    <div className="flex flex-col gap-1.5">
      <span className="font-mono-tech text-[11px] tracking-wider text-[var(--text-muted)] uppercase">
        &gt; QUICK_TOPICS
      </span>
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => (
          <button
            key={topic.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectTopic(topic.starter)}
            aria-label={`Start your message with: ${topic.label}`}
            className="glass glass-hover font-mono-tech inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-xs text-[var(--text)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--neon)] focus-visible:border-[var(--neon)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span aria-hidden="true" className="text-[var(--neon)]">
              +
            </span>
            <span>{topic.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
