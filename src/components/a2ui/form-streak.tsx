"use client";

import type { ComponentProps } from "@/lib/component-registry";

const resultColors: Record<string, { bg: string; text: string; label: string }> = {
  W: { bg: "bg-green-500", text: "text-green-100", label: "W" },
  D: { bg: "bg-yellow-500", text: "text-yellow-100", label: "D" },
  L: { bg: "bg-red-500", text: "text-red-100", label: "L" },
};

export function A2UIFormStreak({ component, resolvers }: ComponentProps) {
  const form = resolvers.resolveString(component.form as string | { path: string } | undefined);
  const label = resolvers.resolveString(component.label as string | { path: string } | undefined);

  if (!form) return null;

  // Show last 10 results
  const results = form.slice(-10).split("");

  return (
    <div className="space-y-2">
      {label && <p className="text-xs text-text-secondary font-medium">{label}</p>}
      <div className="flex gap-1.5">
        {results.map((r, i) => {
          const style = resultColors[r] || { bg: "bg-surface-overlay", text: "text-text-secondary", label: r };
          return (
            <div
              key={i}
              className={`w-7 h-7 rounded-md ${style.bg} flex items-center justify-center`}
            >
              <span className={`text-xs font-bold ${style.text}`}>{style.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
