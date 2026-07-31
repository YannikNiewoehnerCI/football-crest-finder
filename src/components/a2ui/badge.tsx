"use client";

import type { ComponentProps } from "@/lib/component-registry";

/**
 * Custom A2UI Badge component — a small pill, optionally with a color dot.
 * Props: label (text), color (optional hex/CSS color, shown as a dot so
 * arbitrary data-driven colors never break text contrast).
 */
export function A2UIBadge({ component, resolvers }: ComponentProps) {
  const label = resolvers.resolveString(component.label as string | { path: string } | undefined);
  const color = resolvers.resolveString(component.color as string | { path: string } | undefined);

  if (!label) return null;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-overlay px-2.5 py-0.5 text-xs text-text-secondary">
      {color && (
        <span
          className="w-2 h-2 rounded-full shrink-0 border border-border"
          style={{ backgroundColor: color }}
        />
      )}
      {label}
    </span>
  );
}
