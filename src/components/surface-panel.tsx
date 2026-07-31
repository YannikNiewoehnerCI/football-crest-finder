"use client";

import { useEffect, useRef } from "react";
import { A2UIRenderer } from "@/components/a2ui-renderer";
import { ErrorBoundary } from "@/components/error-boundary";
import type { SurfaceState } from "@/lib/a2ui-surface-store";
import type { ClientAction } from "@/lib/a2ui-types";

interface SurfacePanelProps {
  /** Alive surfaces in creation order. */
  surfaceIds: string[];
  focusedId: string;
  onFocus: (id: string) => void;
  getSurface: (surfaceId: string) => SurfaceState | null;
  onAction: (action: ClientAction) => void;
  /** Set when the agent updated an existing surface in place; triggers the flash. */
  flash: { id: string; tick: number } | null;
}

/**
 * The surface panel is the one place where generated UI renders. The chat
 * column only carries reference cards — createSurface opens this panel,
 * updateComponents/updateDataModel redraw it, deleteSurface closes it.
 */
export function SurfacePanel({
  surfaceIds,
  focusedId,
  onFocus,
  getSurface,
  onAction,
  flash,
}: SurfacePanelProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const seenFlashTickRef = useRef(0);

  const surface = getSurface(focusedId);

  // Flash the panel when the shown surface was updated in place.
  useEffect(() => {
    if (!flash || flash.tick === seenFlashTickRef.current) return;
    if (flash.id !== focusedId) return;
    seenFlashTickRef.current = flash.tick;
    const el = contentRef.current;
    if (!el) return;
    el.classList.remove("surface-flash");
    void el.offsetWidth; // restart the CSS animation
    el.classList.add("surface-flash");
  }, [flash, focusedId]);

  return (
    <aside className="flex-1 flex flex-col min-h-0 border-t lg:border-t-0 lg:border-l border-border bg-surface">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-border">
        <span className="w-1.5 h-1.5 bg-ci-yellow rounded-full shrink-0" />
        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wide shrink-0">
          Surface
        </span>
        {surfaceIds.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto ml-2">
            {surfaceIds.map((id) => (
              <button
                key={id}
                onClick={() => onFocus(id)}
                className={`text-[11px] px-2.5 py-1 rounded-full border whitespace-nowrap transition-colors ${
                  id === focusedId
                    ? "border-ci-yellow text-ci-yellow bg-ci-yellow/10"
                    : "border-border text-text-muted hover:text-text-primary hover:border-border-hover"
                }`}
              >
                {id}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {surface?.ready ? (
          <div ref={contentRef} className="rounded-2xl">
            <ErrorBoundary>
              <A2UIRenderer surface={surface} onAction={onAction} />
            </ErrorBoundary>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-xs text-text-muted">
            Building surface…
          </div>
        )}
      </div>

      <p className="text-[10px] text-text-muted px-4 py-2 border-t border-border">
        surface {focusedId} — rendered from the vetted component catalog, updated
        in place by protocol messages
      </p>
    </aside>
  );
}
