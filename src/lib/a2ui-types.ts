// ---------------------------------------------------------------------------
// A2UI v0.9.1 Protocol Types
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
  version: "v0.9.1";
  createSurface: {
    surfaceId: string;
    catalogId: string;
    sendDataModel?: boolean;
  };
}

export interface UpdateComponentsMessage {
  version: "v0.9.1";
  updateComponents: {
    surfaceId: string;
    components: A2UIComponent[];
  };
}

export interface UpdateDataModelMessage {
  version: "v0.9.1";
  updateDataModel: {
    surfaceId: string;
    path?: string;
    value: unknown;
  };
}

export interface DeleteSurfaceMessage {
  version: "v0.9.1";
  deleteSurface: { surfaceId: string };
}

export type A2UIMessage =
  | CreateSurfaceMessage
  | UpdateComponentsMessage
  | UpdateDataModelMessage
  | DeleteSurfaceMessage;

/**
 * App-level transport message (NOT part of the A2UI spec): a plain
 * conversational answer. The agent sends this when a text reply is
 * enough and no generated UI is needed.
 */
export interface AgentTextMessage {
  version: "v0.9.1";
  agentText: { text: string };
}

/** Everything the /api/agent JSONL stream can carry. */
export type StreamMessage = A2UIMessage | AgentTextMessage;

/** One prior chat turn, passed back to the agent for context. */
export interface ChatHistoryEntry {
  role: "user" | "assistant";
  content: string;
}

/** A currently rendered surface the agent may update in place (server-internal). */
export interface ActiveSurfaceInfo {
  surfaceId: string;
  dataModel: Record<string, unknown>;
}

/**
 * Spec-conform transport metadata (client_data_model.json schema): because
 * surfaces are created with sendDataModel: true, the client appends the
 * current data model of every surface to each server-bound message.
 */
export interface ClientDataModelMetadata {
  /** Map of surface IDs to their current data models. */
  surfaces: Record<string, unknown>;
}

// -- Protocol Messages (Client → Server) ------------------------------------

export interface ClientAction {
  version: "v0.9.1";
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
export function isAgentText(m: StreamMessage): m is AgentTextMessage {
  return "agentText" in m;
}
