"use client";

import type { ComponentProps } from "@/lib/component-registry";

export function A2UITextField({ component, resolvers, onAction }: ComponentProps) {
  const label = resolvers.resolveString(component.label as string | { path: string } | undefined);
  const value = resolvers.resolveString(component.value as string | { path: string } | undefined);
  const placeholder = resolvers.resolveString(component.placeholder as string | { path: string } | undefined);
  const variant = (component.variant as string) || "shortText";
  const isLongText = variant === "longText";

  const handleChange = (newValue: string) => {
    // Fire a change event that the parent can handle for two-way binding
    onAction(component.id, {
      event: {
        name: "input_changed",
        context: { value: newValue },
      },
    });
  };

  const className =
    "w-full bg-surface-raised border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-ci-yellow transition-colors";

  return (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-xs text-text-secondary font-medium">{label}</label>}
      {isLongText ? (
        <textarea
          className={`${className} min-h-[80px] resize-y`}
          placeholder={placeholder}
          defaultValue={value}
          onChange={(e) => handleChange(e.target.value)}
        />
      ) : (
        <input
          type={variant === "number" ? "number" : variant === "obscured" ? "password" : "text"}
          className={className}
          placeholder={placeholder}
          defaultValue={value}
          onChange={(e) => handleChange(e.target.value)}
        />
      )}
    </div>
  );
}
