"use client";

import { useState, useEffect, useRef } from "react";
import { ProtocolLog } from "@/components/protocol-log";
import { ChatInput } from "@/components/chat-input";
import { SurfacePanel } from "@/components/surface-panel";
import { registerAllComponents } from "@/components/a2ui/register-all";
import { useAgentStream } from "@/hooks/use-agent-stream";

/** Empty-state suggestions — each one demonstrates a different agent decision. */
const SUGGESTIONS = [
  "Wie ist das Wetter heute in Aachen?", // → text
  "Welche Vereine spielen in der 3. Liga?", // → UI list
  "Vergleiche das Wetter in Aachen, Köln und Dortmund", // → UI from a non-football tool
  "Clubs with black and yellow colors", // → UI list
];

/** Follow-up suggestions — the live-demo run-through (see demo-prompts.txt). */
const FOLLOW_UPS = [
  "Welche Vereine spielen in der 3. Liga?",
  "Entferne die Zweitmannschaften aus der Liste",
  "Zeige mir Statistiken zu Alemannia Aachen",
  "Räum die Ansicht weg",
];

export default function Home() {
  registerAllComponents();
  const [showJson, setShowJson] = useState(false);
  const [layoutMode, setLayoutMode] = useState<"strict" | "free">("strict");
  const {
    loading,
    jsonLog,
    entries,
    getSurface,
    surfaceCount,
    updatedSurface,
    submitQuery,
    submitAction,
  } = useAgentStream(layoutMode);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const lastSeenSurfaceIdRef = useRef<string | null>(null);
  const seenUpdateTickRef = useRef(0);

  // Alive surfaces in creation order — these drive the panel and its tabs.
  const aliveSurfaceIds = entries
    .filter((e) => e.kind === "surface" && e.surfaceId && getSurface(e.surfaceId)?.ready)
    .map((e) => e.surfaceId!);

  // Focus policy: a newly created surface takes the panel; an in-place update
  // pulls its surface into focus. Manual tab clicks win in between.
  const newestSurfaceId = aliveSurfaceIds[aliveSurfaceIds.length - 1] ?? null;
  useEffect(() => {
    if (newestSurfaceId && newestSurfaceId !== lastSeenSurfaceIdRef.current) {
      lastSeenSurfaceIdRef.current = newestSurfaceId;
      setFocusedId(newestSurfaceId);
    }
  }, [newestSurfaceId]);
  useEffect(() => {
    if (updatedSurface && updatedSurface.tick !== seenUpdateTickRef.current) {
      seenUpdateTickRef.current = updatedSurface.tick;
      setFocusedId(updatedSurface.id);
    }
  }, [updatedSurface]);

  // The chat column always follows the newest message; the panel keeps its
  // own scroll position.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length, loading]);

  const effectiveFocusedId =
    focusedId && aliveSurfaceIds.includes(focusedId) ? focusedId : newestSurfaceId;
  const panelOpen = effectiveFocusedId !== null;

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Football Crest Finder
          </h1>
          <p className="text-xs text-text-muted">
            A2UI v0.9.1 — The agent decides: plain text when it suffices, generated UI when it helps
          </p>
        </div>
        <div className="flex items-center gap-2">
          {surfaceCount > 0 && (
            <span className="text-xs text-ci-yellow/80 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-ci-yellow rounded-full" />
              {surfaceCount} surface{surfaceCount !== 1 ? "s" : ""} active
            </span>
          )}
          <button
            onClick={() => setLayoutMode((m) => (m === "strict" ? "free" : "strict"))}
            title="strict: der Prompt gibt die Anordnung vor · free: das Modell komponiert selbst"
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              layoutMode === "free"
                ? "border-ci-yellow text-ci-yellow bg-ci-yellow/10"
                : "border-border text-text-secondary hover:text-text-primary"
            }`}
          >
            Layout: {layoutMode}
          </button>
          <button
            onClick={() => setShowJson((v) => !v)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              showJson
                ? "border-ci-yellow text-ci-yellow bg-ci-yellow/10"
                : "border-border text-text-secondary hover:text-text-primary"
            }`}
          >
            {showJson ? "Hide Protocol" : "Show Protocol"}
          </button>
        </div>
      </header>

      {/* Chat column + surface panel */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className={`mx-auto w-full ${panelOpen ? "" : "max-w-3xl"} h-full`}>
              {/* Empty state */}
              {entries.length === 0 && !loading && (
                <div className="flex flex-col items-center justify-center h-full gap-6 text-center">
                  <div>
                    <h2 className="text-2xl font-bold text-text-primary mb-2">
                      Football Crest Finder
                    </h2>
                    <p className="text-text-secondary text-sm max-w-md">
                      Chat with the agent about anything. Simple questions get a plain
                      text answer — when football data deserves an interface, the agent
                      generates one via A2UI protocol messages instead.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        onClick={() => submitQuery(s)}
                        className="text-xs px-3 py-1.5 rounded-full border border-border text-text-secondary hover:text-ci-yellow hover:border-ci-yellow/50 transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat history */}
              {entries.length > 0 && (
                <div className="space-y-4">
                  {entries.map((entry) => {
                    if (entry.role === "user") {
                      return (
                        <div key={entry.id} className="flex justify-end">
                          <div className="bg-ci-yellow/10 border border-ci-yellow/20 rounded-2xl rounded-br-sm px-4 py-2 max-w-md">
                            <p className="text-sm text-ci-yellow">{entry.text}</p>
                          </div>
                        </div>
                      );
                    }
                    if (entry.kind === "text") {
                      return (
                        <div key={entry.id} className="flex justify-start">
                          <div className="bg-surface-raised border border-border rounded-2xl rounded-bl-sm px-4 py-2 max-w-lg">
                            <p className="text-sm text-text-primary whitespace-pre-wrap">{entry.text}</p>
                          </div>
                        </div>
                      );
                    }
                    // Surface entry: a compact reference card — the surface itself
                    // lives in the panel. Clicking focuses it there.
                    const alive = entry.surfaceId
                      ? getSurface(entry.surfaceId)?.ready
                      : false;
                    if (!alive) {
                      return (
                        <div key={entry.id} className="flex justify-start">
                          <div className="border border-dashed border-border rounded-2xl rounded-bl-sm px-4 py-2">
                            <p className="text-xs text-text-muted">
                              Surface {entry.surfaceId} removed — deleteSurface
                            </p>
                          </div>
                        </div>
                      );
                    }
                    const isFocused = entry.surfaceId === effectiveFocusedId;
                    return (
                      <div key={entry.id} className="flex justify-start">
                        <button
                          onClick={() => setFocusedId(entry.surfaceId!)}
                          className={`flex items-center gap-2 rounded-2xl rounded-bl-sm px-4 py-2.5 border text-left transition-colors ${
                            isFocused
                              ? "border-ci-yellow/60 bg-ci-yellow/10"
                              : "border-border bg-surface-raised hover:border-border-hover"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 bg-ci-yellow rounded-full shrink-0" />
                          <span className="text-xs text-text-primary">
                            Generated UI — surface {entry.surfaceId}
                          </span>
                          <span className="text-[10px] text-text-muted">
                            {isFocused ? "shown in panel" : "click to show"}
                          </span>
                        </button>
                      </div>
                    );
                  })}

                  {/* Loading bubble */}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="bg-surface-raised border border-border rounded-2xl rounded-bl-sm px-4 py-3">
                        <div className="flex items-center gap-2 text-text-muted text-xs">
                          <div className="w-2 h-2 bg-ci-yellow rounded-full animate-pulse" />
                          Agent is thinking — text or UI?
                          {jsonLog.length > 0 && (
                            <span>· {jsonLog.length} message{jsonLog.length !== 1 ? "s" : ""}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {showJson && <ProtocolLog messages={jsonLog} />}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>
          </div>

          {/* Follow-up chips: demo in-place surface updates */}
          {entries.length > 0 && !loading && (
            <div className="flex flex-wrap gap-2 px-6 pb-2">
              {FOLLOW_UPS.map((s) => (
                <button
                  key={s}
                  onClick={() => submitQuery(s)}
                  className="text-xs px-3 py-1 rounded-full border border-border text-text-muted hover:text-ci-yellow hover:border-ci-yellow/50 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <ChatInput onSubmit={submitQuery} disabled={loading} />
        </div>

        {panelOpen && (
          <div className="lg:w-[46%] xl:w-[48%] max-h-[45vh] lg:max-h-none flex flex-col min-h-0">
            <SurfacePanel
              surfaceIds={aliveSurfaceIds}
              focusedId={effectiveFocusedId!}
              onFocus={setFocusedId}
              getSurface={getSurface}
              onAction={submitAction}
              flash={updatedSurface}
            />
          </div>
        )}
      </div>
    </div>
  );
}
