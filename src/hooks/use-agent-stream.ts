"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useSurfaces } from "@/lib/a2ui-surface-store";
import type { StreamMessage, ClientAction, ChatHistoryEntry, ClientDataModelMetadata } from "@/lib/a2ui-types";
import type { LayoutMode } from "@/lib/prompts/system-prompt";
import { isAgentText } from "@/lib/a2ui-types";

export interface ChatEntry {
  id: number;
  role: "user" | "agent";
  kind: "text" | "surface";
  text?: string;
  /** For surface entries: the A2UI surface this turn created. */
  surfaceId?: string;
}

function parseJsonlLine(line: string): StreamMessage | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as StreamMessage;
  } catch {
    console.warn("Failed to parse JSONL line:", line);
    return null;
  }
}

let nextEntryId = 1;

export function useAgentStream(layoutMode: LayoutMode = "strict") {
  const [loading, setLoading] = useState(false);
  const [jsonLog, setJsonLog] = useState<StreamMessage[]>([]);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  /** Set when a turn updates an EXISTING surface in place (tick makes repeats distinct). */
  const [updatedSurface, setUpdatedSurface] = useState<{ id: string; tick: number } | null>(null);
  const { processMessage, getSurface, surfaceCount } = useSurfaces();
  const abortRef = useRef<AbortController | null>(null);
  const lastQueryRef = useRef<string | null>(null);
  const updateTickRef = useRef(0);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  /** Compact conversation context for the LLM. Surfaces become a placeholder. */
  const buildHistory = useCallback((current: ChatEntry[]): ChatHistoryEntry[] => {
    return current.map((e) =>
      e.role === "user"
        ? { role: "user" as const, content: e.text ?? "" }
        : {
            role: "assistant" as const,
            content:
              e.kind === "text"
                ? e.text ?? ""
                : `[Rendered interactive A2UI surface "${e.surfaceId}" answering this request]`,
          }
    );
  }, []);

  /**
   * Spec behavior for sendDataModel: true — append the data model of every
   * rendered surface to each server-bound message (client_data_model.json).
   */
  const buildMetadata = useCallback(
    (current: ChatEntry[]): ClientDataModelMetadata => {
      const surfaces: Record<string, unknown> = {};
      for (const e of current) {
        if (e.kind !== "surface" || !e.surfaceId) continue;
        const s = getSurface(e.surfaceId);
        if (s?.ready) surfaces[e.surfaceId] = s.dataModel.getAll();
      }
      return { surfaces };
    },
    [getSurface]
  );

  const streamQuery = useCallback(
    async (
      query: string,
      action: ClientAction | undefined,
      history: ChatHistoryEntry[],
      metadata: ClientDataModelMetadata
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setJsonLog([]);

      // Every turn creates its own surface (unique surfaceId), so earlier
      // views in the chat stay alive and interactive.
      let surfaceEntryAdded = false;
      const createdThisTurn = new Set<string>();

      const handleMessage = (msg: StreamMessage) => {
        setJsonLog((prev) => [...prev, msg]);
        if (isAgentText(msg)) {
          setEntries((prev) => [
            ...prev,
            { id: nextEntryId++, role: "agent", kind: "text", text: msg.agentText.text },
          ]);
          return;
        }
        if ("createSurface" in msg) {
          createdThisTurn.add(msg.createSurface.surfaceId);
          if (!surfaceEntryAdded) {
            surfaceEntryAdded = true;
            setEntries((prev) => [
              ...prev,
              {
                id: nextEntryId++,
                role: "agent",
                kind: "surface",
                surfaceId: msg.createSurface.surfaceId,
              },
            ]);
          }
        }
        // An update targeting a surface from an EARLIER turn: surface it to
        // the UI so it can scroll to and highlight the changed view.
        const targetId =
          "updateComponents" in msg
            ? msg.updateComponents.surfaceId
            : "updateDataModel" in msg
              ? msg.updateDataModel.surfaceId
              : null;
        if (targetId && !createdThisTurn.has(targetId)) {
          setUpdatedSurface({ id: targetId, tick: ++updateTickRef.current });
        }
        processMessage(msg);
      };

      try {
        const body = action
          ? { action, history, metadata, layoutMode }
          : { query, history, metadata, layoutMode };

        const response = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop()!;

          for (const line of lines) {
            const msg = parseJsonlLine(line);
            if (msg) handleMessage(msg);
          }
        }

        // Process remaining buffer
        if (buffer.trim()) {
          const msg = parseJsonlLine(buffer);
          if (msg) handleMessage(msg);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Stream error:", err);
          setEntries((prev) => [
            ...prev,
            {
              id: nextEntryId++,
              role: "agent",
              kind: "text",
              text: "Something went wrong while contacting the agent. Please try again.",
            },
          ]);
        }
      } finally {
        setLoading(false);
      }
    },
    [processMessage, layoutMode]
  );

  const submitQuery = useCallback(
    (query: string) => {
      const trimmed = query.trim();
      if (!trimmed || loading) return;
      lastQueryRef.current = trimmed;
      const history = buildHistory(entries);
      const metadata = buildMetadata(entries);
      setEntries((prev) => [...prev, { id: nextEntryId++, role: "user", kind: "text", text: trimmed }]);
      streamQuery(trimmed, undefined, history, metadata);
    },
    [loading, entries, buildHistory, buildMetadata, streamQuery]
  );

  const submitAction = useCallback(
    (action: ClientAction) => {
      const history = buildHistory(entries);
      const metadata = buildMetadata(entries);
      if (action.action.name === "back") {
        if (lastQueryRef.current) streamQuery(lastQueryRef.current, undefined, history, metadata);
        return;
      }
      const label =
        typeof action.action.context?.clubName === "string"
          ? `View details: ${action.action.context.clubName}`
          : action.action.name;
      setEntries((prev) => [...prev, { id: nextEntryId++, role: "user", kind: "text", text: label }]);
      streamQuery("", action, history, metadata);
    },
    [entries, buildHistory, buildMetadata, streamQuery]
  );

  return {
    loading,
    jsonLog,
    entries,
    getSurface,
    surfaceCount,
    updatedSurface,
    submitQuery,
    submitAction,
  };
}
