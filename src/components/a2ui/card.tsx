"use client";

import type { ComponentProps } from "@/lib/component-registry";
import type { ChildList } from "@/lib/a2ui-types";

export function A2UICard({ component, resolvers }: ComponentProps) {
  const content = component.child
    ? resolvers.resolveChild(component.child as string)
    : resolvers.resolveChildren(component.children as ChildList);

  return (
    <div className="bg-surface-raised border border-border rounded-xl p-5 hover:border-border-hover transition-colors">
      {Array.isArray(content) ? (
        <div className="flex flex-col gap-3">{content}</div>
      ) : (
        content
      )}
    </div>
  );
}
