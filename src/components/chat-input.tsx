"use client";

import { useState } from "react";

interface ChatInputProps {
  onSubmit: (query: string) => void;
  disabled: boolean;
}

export function ChatInput({ onSubmit, disabled }: ChatInputProps) {
  const [input, setInput] = useState("");

  function handleSubmit() {
    const trimmed = input.trim();
    if (!trimmed || disabled) return;
    setInput("");
    onSubmit(trimmed);
  }

  return (
    <div className="border-t border-border px-6 py-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Describe a crest... e.g. "red and white with an eagle"'
          className="flex-1 bg-surface-raised border border-border rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-ci-yellow transition-colors"
          disabled={disabled}
        />
        <button
          type="submit"
          disabled={disabled || !input.trim()}
          className="bg-ci-yellow hover:bg-ci-yellow-light disabled:bg-surface-overlay disabled:text-text-muted text-ci-grey-dark px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
        >
          Send
        </button>
      </form>
    </div>
  );
}
