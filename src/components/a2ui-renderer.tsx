"use client";

import React, { useCallback, useMemo } from "react";
import type { SurfaceState } from "@/lib/a2ui-surface-store";
import type { A2UIComponent, ChildList, DynamicString, DynamicNumber, DynamicBoolean, ClientAction } from "@/lib/a2ui-types";
import { getRenderer, type ComponentResolvers } from "@/lib/component-registry";

// ---------------------------------------------------------------------------
// Scope: tracks the current data context for template iteration
// ---------------------------------------------------------------------------

interface Scope {
  basePath: string; // e.g. "/clubs/2"
}

// ---------------------------------------------------------------------------
// Main Renderer
// ---------------------------------------------------------------------------

export function A2UIRenderer({
  surface,
  onAction,
}: {
  surface: SurfaceState;
  onAction: (action: ClientAction) => void;
}) {
  if (!surface.ready) {
    return (
      <div className="flex items-center gap-2 text-text-muted text-sm py-8 justify-center">
        <div className="w-2 h-2 bg-ci-yellow rounded-full animate-pulse" />
        Waiting for components...
      </div>
    );
  }

  return (
    <RenderNode
      componentId="root"
      surface={surface}
      onAction={onAction}
      scope={null}
    />
  );
}

// ---------------------------------------------------------------------------
// Recursive node renderer
// ---------------------------------------------------------------------------

function RenderNode({
  componentId,
  surface,
  onAction,
  scope,
}: {
  componentId: string;
  surface: SurfaceState;
  onAction: (action: ClientAction) => void;
  scope: Scope | null;
}) {
  const component = surface.components.get(componentId);
  if (!component) {
    return null;
  }

  const Renderer = getRenderer(component.component);
  if (!Renderer) {
    return (
      <div className="text-red-400 text-xs p-2 border border-red-800/50 rounded">
        Unknown component: {component.component}
      </div>
    );
  }

  const resolvers = useMemo(
    () => buildResolvers(surface, scope, onAction),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [surface, scope?.basePath, onAction]
  );

  const handleAction = useCallback((sourceId: string, action: A2UIComponent["action"]) => {
    if (!action?.event) return;

    // Resolve context values
    const resolvedContext: Record<string, unknown> = {};
    if (action.event.context) {
      for (const [key, val] of Object.entries(action.event.context)) {
        resolvedContext[key] = resolvers.resolveString(val as DynamicString);
      }
    }

    onAction({
      version: "v0.9.1",
      action: {
        name: action.event.name,
        surfaceId: surface.surfaceId || "",
        sourceComponentId: sourceId,
        timestamp: new Date().toISOString(),
        context: resolvedContext,
      },
    });
  }, [resolvers, onAction, surface.surfaceId]);

  return <Renderer component={component} resolvers={resolvers} onAction={handleAction} />;
}

// ---------------------------------------------------------------------------
// Build resolver functions for a given scope
// ---------------------------------------------------------------------------

function buildResolvers(
  surface: SurfaceState,
  scope: Scope | null,
  onAction: (action: ClientAction) => void
): ComponentResolvers {
  const { dataModel } = surface;

  function resolvePath(pointer: string): unknown {
    // Relative path (no leading /) resolves against scope
    if (scope && !pointer.startsWith("/")) {
      return dataModel.get(`${scope.basePath}/${pointer}`);
    }
    return dataModel.get(pointer);
  }

  function isBinding(value: unknown): value is { path: string } {
    return (
      typeof value === "object" &&
      value !== null &&
      "path" in value &&
      typeof (value as { path: unknown }).path === "string"
    );
  }

  function resolveString(value: DynamicString | undefined): string {
    if (value == null) return "";
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    if (isBinding(value)) {
      const resolved = resolvePath(value.path);
      return resolved != null ? String(resolved) : "";
    }
    return "";
  }

  function resolveNumber(value: DynamicNumber | undefined): number {
    if (value == null) return 0;
    if (typeof value === "number") return value;
    if (typeof value === "string") return Number(value) || 0;
    if (isBinding(value)) {
      const resolved = resolvePath(value.path);
      return typeof resolved === "number" ? resolved : Number(resolved) || 0;
    }
    return 0;
  }

  function resolveBoolean(value: DynamicBoolean | undefined): boolean {
    if (value == null) return false;
    if (typeof value === "boolean") return value;
    if (isBinding(value)) return !!resolvePath(value.path);
    return !!value;
  }

  function resolveRaw(value: unknown): unknown {
    if (isBinding(value)) return resolvePath(value.path);
    return value;
  }

  function resolveChild(id: string | undefined): React.ReactNode {
    if (!id) return null;
    return (
      <RenderNode
        key={id}
        componentId={id}
        surface={surface}
        onAction={onAction}
        scope={scope}
      />
    );
  }

  function resolveChildren(children: ChildList | undefined): React.ReactNode[] {
    if (!children) return [];

    // Static ID list
    if (Array.isArray(children)) {
      return children.map((id) => (
        <RenderNode
          key={id}
          componentId={id}
          surface={surface}
          onAction={onAction}
          scope={scope}
        />
      ));
    }

    // Template: { componentId, path }
    const { componentId, path } = children;
    const resolvedPath = scope && !path.startsWith("/")
      ? `${scope.basePath}/${path}`
      : path;
    const array = dataModel.get(resolvedPath);

    if (!Array.isArray(array)) return [];

    return array.map((_, index) => {
      const childScope: Scope = { basePath: `${resolvedPath}/${index}` };
      return (
        <RenderNode
          key={`${componentId}-${index}`}
          componentId={componentId}
          surface={surface}
          onAction={onAction}
          scope={childScope}
        />
      );
    });
  }

  return { resolveString, resolveNumber, resolveBoolean, resolveRaw, resolveChild, resolveChildren };
}
