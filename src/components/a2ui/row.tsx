"use client";

import type { ComponentProps } from "@/lib/component-registry";
import type { ChildList } from "@/lib/a2ui-types";

const justifyMap: Record<string, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  spaceBetween: "justify-between",
  spaceAround: "justify-around",
  spaceEvenly: "justify-evenly",
  stretch: "justify-stretch",
};

const alignMap: Record<string, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};

export function A2UIRow({ component, resolvers }: ComponentProps) {
  const justify = justifyMap[(component.justify as string) || "start"] || "justify-start";
  const align = alignMap[(component.align as string) || "center"] || "items-center";
  const gap = component.gap as string | undefined;
  const gapClass = gap ? `gap-${gap}` : "gap-3";

  return (
    <div className={`flex flex-row flex-wrap ${justify} ${align} ${gapClass}`}>
      {resolvers.resolveChildren(component.children as ChildList)}
    </div>
  );
}
