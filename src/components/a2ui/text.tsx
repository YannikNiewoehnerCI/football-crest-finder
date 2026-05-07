"use client";

import type { ComponentProps } from "@/lib/component-registry";
import { prop } from "@/lib/component-registry";

const variantClasses: Record<string, string> = {
  h1: "text-2xl font-bold text-text-primary",
  h2: "text-xl font-semibold text-text-primary",
  h3: "text-lg font-medium text-text-primary",
  h4: "text-base font-medium text-text-primary",
  h5: "text-sm font-medium text-text-primary",
  caption: "text-xs text-text-muted",
  body: "text-sm text-text-secondary",
};

export function A2UIText({ component, resolvers }: ComponentProps) {
  const text = resolvers.resolveString(prop(component, "text", undefined));
  const variant = prop(component, "variant", "body");
  const Tag = variant.startsWith("h") && variant.length === 2
    ? (variant as "h1" | "h2" | "h3" | "h4" | "h5")
    : "p";

  return <Tag className={variantClasses[variant] || variantClasses.body}>{text}</Tag>;
}
