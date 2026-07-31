"use client";

import type { ComponentProps } from "@/lib/component-registry";

/**
 * Custom A2UI BarChart component.
 *
 * Demonstrates how A2UI catalogs can be extended with domain-specific
 * components. This renders a horizontal bar chart from data-bound values.
 *
 * Expected data shape (via path binding):
 *   bars: [{ label: "Wins", value: 12, color: "#22c55e" }, ...]
 */
export function A2UIBarChart({ component, resolvers }: ComponentProps) {
  const title = resolvers.resolveString(component.title as string | { path: string } | undefined);
  // `bars` may be a literal array, a path binding to an array, and each
  // bar's label/value/color may itself be a literal or a path binding.
  const barsRaw = resolvers.resolveRaw(component.bars);

  const bars: Array<{ label: string; value: number; color?: string }> =
    Array.isArray(barsRaw)
      ? barsRaw.map((bar: Record<string, unknown>) => ({
          label: resolvers.resolveString(bar?.label as string | { path: string } | undefined),
          value: resolvers.resolveNumber(bar?.value as number | { path: string } | undefined),
          color: resolvers.resolveString(bar?.color as string | { path: string } | undefined) || undefined,
        }))
      : [];

  if (bars.length === 0) {
    return <div className="text-sm text-text-muted">No chart data</div>;
  }

  const maxValue = Math.max(...bars.map((b) => b.value), 1);

  const defaultColors = ["#22c55e", "#f59e0b", "#ef4444", "#3b82f6", "#a855f7", "#06b6d4"];

  return (
    <div className="w-full space-y-3">
      {title && (
        <h4 className="text-sm font-semibold text-text-primary">{title}</h4>
      )}
      <div className="space-y-2.5">
        {bars.map((bar, i) => {
          const pct = Math.round((bar.value / maxValue) * 100);
          const color = bar.color || defaultColors[i % defaultColors.length];
          return (
            <div key={i} className="flex items-center gap-3">
              <span className="text-xs text-text-secondary w-20 text-right shrink-0">
                {bar.label}
              </span>
              <div className="flex-1 bg-surface-overlay rounded-full h-6 overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(pct, 2)}%`, backgroundColor: color }}
                />
                <span className="absolute inset-0 flex items-center px-3 text-xs font-medium text-text-primary">
                  {bar.value}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
