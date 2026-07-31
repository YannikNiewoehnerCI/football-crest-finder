import React from "react";
import type { A2UIComponent, DynamicString, DynamicNumber, DynamicBoolean, ChildList } from "./a2ui-types";

// ---------------------------------------------------------------------------
// The resolver interface passed to every registered component.
// Components never access the data model directly — they call resolvers.
// ---------------------------------------------------------------------------

export interface ComponentResolvers {
  resolveString: (value: DynamicString | undefined) => string;
  resolveNumber: (value: DynamicNumber | undefined) => number;
  resolveBoolean: (value: DynamicBoolean | undefined) => boolean;
  /** Resolves a path binding to the raw data-model value; literals pass through. */
  resolveRaw: (value: unknown) => unknown;
  resolveChild: (id: string | undefined) => React.ReactNode;
  resolveChildren: (children: ChildList | undefined) => React.ReactNode[];
}

export interface ComponentProps {
  component: A2UIComponent;
  resolvers: ComponentResolvers;
  onAction: (componentId: string, action: A2UIComponent["action"]) => void;
}

export type ComponentRenderer = React.FC<ComponentProps>;

// ---------------------------------------------------------------------------
// Global registry
// ---------------------------------------------------------------------------

const registry = new Map<string, ComponentRenderer>();

export function register(type: string, renderer: ComponentRenderer): void {
  registry.set(type, renderer);
}

export function getRenderer(type: string): ComponentRenderer | undefined {
  return registry.get(type);
}

export function getAllTypes(): string[] {
  return Array.from(registry.keys());
}

export function prop<T>(component: A2UIComponent, key: string, fallback: T): T {
  const val = component[key];
  return val != null ? (val as T) : fallback;
}
