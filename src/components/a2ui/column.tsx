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
};

const alignMap: Record<string, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};

export function A2UIColumn({ component, resolvers }: ComponentProps) {
  const justify = justifyMap[(component.justify as string) || "start"] || "justify-start";
  const align = alignMap[(component.align as string) || "stretch"] || "items-stretch";

  return (
    <div className={`flex flex-col ${justify} ${align} gap-3`}>
      {resolvers.resolveChildren(component.children as ChildList)}
    </div>
  );
}
