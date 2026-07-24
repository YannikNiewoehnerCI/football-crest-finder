"use client";

import { useReducer, useRef, useEffect, useCallback } from "react";
import { DataModel } from "./a2ui-data-model";
import type { A2UIComponent, A2UIMessage } from "./a2ui-types";
import {
  isCreateSurface,
  isUpdateComponents,
  isUpdateDataModel,
  isDeleteSurface,
} from "./a2ui-types";

// ---------------------------------------------------------------------------
// Surface state
// ---------------------------------------------------------------------------

export interface SurfaceState {
  surfaceId: string | null;
  catalogId: string | null;
  components: Map<string, A2UIComponent>;
  dataModel: DataModel;
  ready: boolean;
}

interface SurfaceRecord {
  surfaceId: string;
  catalogId: string | null;
  components: Map<string, A2UIComponent>;
  dataModel: DataModel;
}

// ---------------------------------------------------------------------------
// Hook — manages MULTIPLE surfaces keyed by surfaceId.
//
// A2UI surfaces are addressable: every protocol message carries a surfaceId,
// so several surfaces can coexist and stay interactive. Earlier chat turns
// keep their rendered views alive; updates always target their own surface.
// ---------------------------------------------------------------------------

export function useSurfaces() {
  const surfacesRef = useRef(new Map<string, SurfaceRecord>());
  const unsubsRef = useRef(new Map<string, () => void>());
  const [, forceRender] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    const unsubs = unsubsRef.current;
    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  const processMessage = useCallback((msg: A2UIMessage) => {
    const surfaces = surfacesRef.current;
    const unsubs = unsubsRef.current;

    if (isCreateSurface(msg)) {
      const { surfaceId, catalogId } = msg.createSurface;
      unsubs.get(surfaceId)?.();
      const dataModel = new DataModel();
      unsubs.set(surfaceId, dataModel.subscribe(() => forceRender()));
      surfaces.set(surfaceId, {
        surfaceId,
        catalogId,
        components: new Map(),
        dataModel,
      });
    } else if (isUpdateComponents(msg)) {
      const record = surfaces.get(msg.updateComponents.surfaceId);
      if (!record) return;
      for (const c of msg.updateComponents.components) {
        record.components.set(c.id, c);
      }
    } else if (isUpdateDataModel(msg)) {
      const record = surfaces.get(msg.updateDataModel.surfaceId);
      if (!record) return;
      const { path, value } = msg.updateDataModel;
      if (value === undefined) {
        // Spec: omitting `value` removes the key at `path`.
        record.dataModel.delete(path ?? "/");
      } else if (!path || path === "/") {
        record.dataModel.replace(value);
      } else {
        record.dataModel.set(path, value);
      }
    } else if (isDeleteSurface(msg)) {
      const { surfaceId } = msg.deleteSurface;
      unsubs.get(surfaceId)?.();
      unsubs.delete(surfaceId);
      surfaces.delete(surfaceId);
    }
    forceRender();
  }, []);

  /** Snapshot a surface for rendering; null if it doesn't exist. */
  const getSurface = useCallback((surfaceId: string): SurfaceState | null => {
    const record = surfacesRef.current.get(surfaceId);
    if (!record) return null;
    return {
      surfaceId: record.surfaceId,
      catalogId: record.catalogId,
      components: record.components,
      dataModel: record.dataModel,
      ready: record.components.has("root"),
    };
  }, []);

  return {
    processMessage,
    getSurface,
    surfaceCount: surfacesRef.current.size,
  };
}
