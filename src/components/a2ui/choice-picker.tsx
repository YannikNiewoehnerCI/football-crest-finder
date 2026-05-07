"use client";

import type { ComponentProps } from "@/lib/component-registry";

interface Choice {
  label: string;
  value: string;
}

export function A2UIChoicePicker({ component, resolvers, onAction }: ComponentProps) {
  const label = resolvers.resolveString(component.label as string | { path: string } | undefined);
  const choices = (component.choices as Choice[]) || [];
  const selected = resolvers.resolveString(component.value as string | { path: string } | undefined);

  return (
    <div className="flex flex-col gap-2">
      {label && <label className="text-xs text-text-secondary font-medium">{label}</label>}
      <div className="flex flex-wrap gap-1.5">
        {choices.map((choice) => {
          const isSelected = selected === choice.value;
          return (
            <button
              key={choice.value}
              onClick={() => onAction(component.id, {
                event: {
                  name: "choice_selected",
                  context: { value: choice.value },
                },
              })}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                isSelected
                  ? "border-ci-yellow text-ci-yellow bg-ci-yellow/10"
                  : "border-border text-text-secondary hover:text-text-primary hover:border-border-hover"
              }`}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
