"use client";

import type { ComponentProps } from "@/lib/component-registry";
import { prop } from "@/lib/component-registry";
import type { DynamicString } from "@/lib/a2ui-types";

const variantClasses: Record<string, string> = {
  default: "bg-surface-overlay hover:bg-border text-text-secondary border border-border",
  primary: "bg-ci-yellow hover:bg-ci-yellow-light text-ci-grey-dark font-semibold",
  borderless: "text-ci-yellow hover:text-ci-yellow-light underline-offset-2 hover:underline",
};

export function A2UIButton({ component, resolvers, onAction }: ComponentProps) {
  const variant = prop(component, "variant", "default");
  const label = component.child
    ? resolvers.resolveChild(prop(component, "child", ""))
    : resolvers.resolveString(prop<DynamicString | undefined>(component, "label", undefined));

  return (
    <button
      type="button"
      onClick={() => onAction(component.id, component.action)}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${variantClasses[variant] || variantClasses.default}`}
    >
      {label}
    </button>
  );
}
