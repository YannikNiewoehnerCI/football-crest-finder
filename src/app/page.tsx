"use client";

import { useState, useEffect, useRef } from "react";
import { A2UIRenderer } from "@/components/a2ui-renderer";
import { ProtocolLog } from "@/components/protocol-log";
import { ChatInput } from "@/components/chat-input";
import { registerAllComponents } from "@/components/a2ui/register-all";
import { ErrorBoundary } from "@/components/error-boundary";
import { useAgentStream } from "@/hooks/use-agent-stream";

/** Empty-state suggestions — each one demonstrates a different agent decision. */
const SUGGESTIONS = [
  "Wie ist das Wetter heute in Aachen?", // → text
  "Vergleiche das Wetter in Aachen, Köln und Dortmund", // → UI from a non-football tool
  "Ich überlege, ein Spiel von Alemannia Aachen zu besuchen — hast du Statistiken?", // → UI with charts
  "Clubs with black and yellow colors", // → UI list
];

/** Follow-up suggestions — shown once a conversation exists; demo in-place updates. */
const FOLLOW_UPS = [
  "Behalte nur die Vereine aus der 3. Liga in der Liste",
  "Füge Borussia Dortmund zur Liste hinzu",
  "Danke, das war hilfreich!",
];

export default function Home() {
  registerAllComponents();
  const [showJson, setShowJson] = useState(false);
  const {
    loading,
    jsonLog,
    entries,
    getSurface,
    surfaceCount,
    updatedSurface,
    submitQuery,
    submitAction,
  } = useAgentStream();
  const bottomRef = useRef<HTMLDivElement>(null);
  const surfaceElsRef = useRef(new Map<string, HTMLDivElement>());
  const seenUpdateTickRef = useRef(0);

  // One scroll policy: an in-place update scrolls to (and flashes) the
  // changed surface; everything else scrolls to the newest message.
  useEffect(() => {
    if (updatedSurface && updatedSurface.tick !== seenUpdateTickRef.current) {
      seenUpdateTickRef.current = updatedSurface.tick;
      const el = surfaceElsRef.current.get(updatedSurface.id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.remove("surface-flash");
        // restart the CSS animation
        void el.offsetWidth;
        el.classList.add("surface-flash");
        return;
      }
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length, loading, surfaceCount, updatedSurface]);

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto">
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

      {/* Main content area */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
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
              // Surface entry: every surface stays alive and interactive.
              const entrySurface = entry.surfaceId ? getSurface(entry.surfaceId) : null;
              if (entrySurface?.ready) {
                return (
                  <div key={entry.id} className="space-y-2">
                    <div
                      ref={(el) => {
                        if (el) surfaceElsRef.current.set(entry.surfaceId!, el);
                        else surfaceElsRef.current.delete(entry.surfaceId!);
                      }}
                      className="bg-surface-raised border border-border rounded-2xl rounded-bl-sm p-5"
                    >
                      <ErrorBoundary>
                        <A2UIRenderer surface={entrySurface} onAction={submitAction} />
                      </ErrorBoundary>
                    </div>
                    <p className="text-[10px] text-text-muted px-1">
                      generated UI — surface {entry.surfaceId}
                    </p>
                  </div>
                );
              }
              return null;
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
  );
}
