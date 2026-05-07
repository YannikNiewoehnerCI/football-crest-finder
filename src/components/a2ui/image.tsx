"use client";

import { useState } from "react";
import type { ComponentProps } from "@/lib/component-registry";
import { prop } from "@/lib/component-registry";

const variantSizes: Record<string, string> = {
  icon: "w-6 h-6",
  avatar: "w-12 h-12 rounded-full",
  smallFeature: "w-16 h-16",
  mediumFeature: "w-24 h-24",
  largeFeature: "w-32 h-32",
  header: "w-full h-48",
};

const fitClasses: Record<string, string> = {
  contain: "object-contain",
  cover: "object-cover",
  fill: "object-fill",
  none: "object-none",
  scaleDown: "object-scale-down",
};

export function A2UIImage({ component, resolvers }: ComponentProps) {
  const url = resolvers.resolveString(prop(component, "url", undefined));
  const alt = resolvers.resolveString(prop(component, "alt", undefined));
  const variant = prop(component, "variant", "smallFeature");
  const fit = prop(component, "fit", "contain");
  const [error, setError] = useState(false);

  const sizeClass = variantSizes[variant] || variantSizes.smallFeature;
  const fitClass = fitClasses[fit] || fitClasses.contain;

  if (error || !url) {
    return (
      <div className={`${sizeClass} bg-surface-overlay flex items-center justify-center text-text-secondary text-xs rounded-lg`}>
        {alt?.charAt(0) || "?"}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt || ""}
      onError={() => setError(true)}
      className={`${sizeClass} ${fitClass} rounded-lg`}
    />
  );
}
