"use client";

import type { ComponentProps } from "@/lib/component-registry";

/**
 * Custom A2UI StatCard component — shows a single metric prominently.
 * Props: label (caption), value (big number), subtitle (optional context)
 */
export function A2UIStatCard({ component, resolvers }: ComponentProps) {
  const label = resolvers.resolveString(component.label as string | { path: string } | undefined);
  const value = resolvers.resolveString(component.value as string | { path: string } | undefined);
  const subtitle = resolvers.resolveString(component.subtitle as string | { path: string } | undefined);

  return (
    <div className="bg-surface-raised border border-border rounded-lg p-4 text-center min-w-[100px]">
      {label && <p className="text-xs text-text-muted mb-1">{label}</p>}
      <p className="text-2xl font-bold text-text-primary">{value || "—"}</p>
      {subtitle && <p className="text-xs text-text-secondary mt-1">{subtitle}</p>}
    </div>
  );
}
