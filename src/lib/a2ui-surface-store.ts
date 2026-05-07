"use client";

import { useReducer, useRef, useEffect, useCallback } from "react";
import { DataModel } from "./a2ui-data-model";
import type {
  A2UIComponent,
  A2UIMessage,
} from "./a2ui-types";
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

// ---------------------------------------------------------------------------
// Reducer for the component map
// ---------------------------------------------------------------------------

type SurfaceAction =
  | { type: "create"; surfaceId: string; catalogId: string }
  | { type: "upsert"; components: A2UIComponent[] }
  | { type: "reset" };

function reducer(
  state: Map<string, A2UIComponent>,
  action: SurfaceAction
): Map<string, A2UIComponent> {
  switch (action.type) {
    case "create":
      return new Map();
    case "upsert": {
      const next = new Map(state);
      for (const c of action.components) {
        next.set(c.id, c);
      }
      return next;
    }
    case "reset":
      return new Map();
  }
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useSurface() {
  const [components, dispatch] = useReducer(reducer, new Map<string, A2UIComponent>());
  const dataModelRef = useRef(new DataModel());
  const surfaceIdRef = useRef<string | null>(null);
  const catalogIdRef = useRef<string | null>(null);
  const [, forceRender] = useReducer((x: number) => x + 1, 0);

  // Subscribe to data model changes to trigger re-renders
  useEffect(() => {
    return dataModelRef.current.subscribe(() => forceRender());
  }, []);

  const processMessage = useCallback((msg: A2UIMessage) => {
    if (isCreateSurface(msg)) {
      surfaceIdRef.current = msg.createSurface.surfaceId;
      catalogIdRef.current = msg.createSurface.catalogId;
      dataModelRef.current = new DataModel();
      dispatch({ type: "create", surfaceId: msg.createSurface.surfaceId, catalogId: msg.createSurface.catalogId });
    } else if (isUpdateComponents(msg)) {
      dispatch({ type: "upsert", components: msg.updateComponents.components });
    } else if (isUpdateDataModel(msg)) {
      const { path, value } = msg.updateDataModel;
      if (!path || path === "/") {
        dataModelRef.current.replace(value);
      } else {
        dataModelRef.current.set(path, value);
      }
      forceRender();
    } else if (isDeleteSurface(msg)) {
      surfaceIdRef.current = null;
      catalogIdRef.current = null;
      dataModelRef.current = new DataModel();
      dispatch({ type: "reset" });
    }
  }, []);

  const reset = useCallback(() => {
    surfaceIdRef.current = null;
    catalogIdRef.current = null;
    dataModelRef.current = new DataModel();
    dispatch({ type: "reset" });
  }, []);

  const surface: SurfaceState = {
    surfaceId: surfaceIdRef.current,
    catalogId: catalogIdRef.current,
    components,
    dataModel: dataModelRef.current,
    ready: components.has("root"),
  };

  return { surface, processMessage, reset };
}
