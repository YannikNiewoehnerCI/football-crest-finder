"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useSurface } from "@/lib/a2ui-surface-store";
import type { A2UIMessage, ClientAction } from "@/lib/a2ui-types";

function parseJsonlLine(line: string): A2UIMessage | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as A2UIMessage;
  } catch {
    console.warn("Failed to parse JSONL line:", line);
    return null;
  }
}

export function useAgentStream() {
  const [loading, setLoading] = useState(false);
  const [jsonLog, setJsonLog] = useState<A2UIMessage[]>([]);
  const [currentQuery, setCurrentQuery] = useState<string | null>(null);
  const { surface, processMessage, reset } = useSurface();
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const streamQuery = useCallback(async (query: string, action?: ClientAction) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setJsonLog([]);
    reset();

    try {
      const body = action ? { action } : { query };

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
          if (msg) {
            setJsonLog((prev) => [...prev, msg]);
            processMessage(msg);
          }
        }
      }

      // Process remaining buffer
      if (buffer.trim()) {
        const msg = parseJsonlLine(buffer);
        if (msg) {
          setJsonLog((prev) => [...prev, msg]);
          processMessage(msg);
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Stream error:", err);
      }
    } finally {
      setLoading(false);
    }
  }, [processMessage, reset]);

  const submitQuery = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed || loading) return;
    setCurrentQuery(trimmed);
    streamQuery(trimmed);
  }, [loading, streamQuery]);

  const submitAction = useCallback((action: ClientAction) => {
    if (action.action.name === "back") {
      if (currentQuery) streamQuery(currentQuery);
      return;
    }
    streamQuery("", action);
  }, [currentQuery, streamQuery]);

  return { surface, loading, jsonLog, currentQuery, submitQuery, submitAction };
}
