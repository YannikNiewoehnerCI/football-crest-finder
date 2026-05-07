// ---------------------------------------------------------------------------
// A2UI v0.9 Protocol Types
// ---------------------------------------------------------------------------

/** A value is either a literal or a data-model path reference. */
export type DynamicString = string | { path: string };
export type DynamicNumber = number | { path: string };
export type DynamicBoolean = boolean | { path: string };

/** Children: static ID list OR a template binding. */
export type ChildList = string[] | { componentId: string; path: string };

// -- Actions ----------------------------------------------------------------

export interface ActionEvent {
  name: string;
  context?: Record<string, DynamicString | DynamicNumber | DynamicBoolean>;
}

export interface Action {
  event?: ActionEvent;
}

// -- Components -------------------------------------------------------------

export interface A2UIComponent {
  id: string;
  component: string;
  /** Single child ID */
  child?: string;
  /** Multiple children (static IDs or template) */
  children?: ChildList;
  /** Action on interaction */
  action?: Action;
  /** All other properties (text, url, variant, etc.) are dynamic. */
  [key: string]: unknown;
}

// -- Protocol Messages (Server → Client) ------------------------------------

export interface CreateSurfaceMessage {
  version: "v0.9";
  createSurface: {
    surfaceId: string;
    catalogId: string;
    sendDataModel?: boolean;
  };
}

export interface UpdateComponentsMessage {
  version: "v0.9";
  updateComponents: {
    surfaceId: string;
    components: A2UIComponent[];
  };
}

export interface UpdateDataModelMessage {
  version: "v0.9";
  updateDataModel: {
    surfaceId: string;
    path?: string;
    value: unknown;
  };
}

export interface DeleteSurfaceMessage {
  version: "v0.9";
  deleteSurface: { surfaceId: string };
}

export type A2UIMessage =
  | CreateSurfaceMessage
  | UpdateComponentsMessage
  | UpdateDataModelMessage
  | DeleteSurfaceMessage;

// -- Protocol Messages (Client → Server) ------------------------------------

export interface ClientAction {
  version: "v0.9";
  action: {
    name: string;
    surfaceId: string;
    sourceComponentId: string;
    timestamp: string;
    context: Record<string, unknown>;
  };
}

// -- Helpers ----------------------------------------------------------------

export function isCreateSurface(m: A2UIMessage): m is CreateSurfaceMessage {
  return "createSurface" in m;
}
export function isUpdateComponents(m: A2UIMessage): m is UpdateComponentsMessage {
  return "updateComponents" in m;
}
export function isUpdateDataModel(m: A2UIMessage): m is UpdateDataModelMessage {
  return "updateDataModel" in m;
}
export function isDeleteSurface(m: A2UIMessage): m is DeleteSurfaceMessage {
  return "deleteSurface" in m;
}
