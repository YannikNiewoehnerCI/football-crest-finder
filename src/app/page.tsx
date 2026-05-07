"use client";

import { useState } from "react";
import { A2UIRenderer } from "@/components/a2ui-renderer";
import { ProtocolLog } from "@/components/protocol-log";
import { ChatInput } from "@/components/chat-input";
import { registerAllComponents } from "@/components/a2ui/register-all";
import { ErrorBoundary } from "@/components/error-boundary";
import { useAgentStream } from "@/hooks/use-agent-stream";

const SUGGESTIONS = [
  "Show me clubs with red and white crests",
  "Find clubs with an eagle symbol",
  "German football clubs",
  "Clubs with black and yellow colors",
  "Italian clubs",
  "Blue and white crests",
];

export default function Home() {
  registerAllComponents();
  const [showJson, setShowJson] = useState(false);
  const { surface, loading, jsonLog, currentQuery, submitQuery, submitAction } = useAgentStream();

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div>
          <h1 className="text-xl font-bold text-text-primary">
            Football Crest Finder
          </h1>
          <p className="text-xs text-text-muted">
            A2UI v0.9 — Flat component graph · Separated data model · SSE streaming
          </p>
        </div>
        <div className="flex items-center gap-2">
          {surface.ready && (
            <span className="text-xs text-ci-yellow/80 flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-ci-yellow rounded-full" />
              Surface active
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
        {!surface.ready && !loading && (
          <div className="flex flex-col items-center justify-center h-full gap-6 text-center">
            <div>
              <h2 className="text-2xl font-bold text-text-primary mb-2">
                Football Crest Finder
              </h2>
              <p className="text-text-secondary text-sm max-w-md">
                Describe the kind of football crest you&apos;re looking for. The agent
                builds a flat A2UI component graph with a separate data model — no HTML,
                just protocol messages.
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

        {/* Loading state */}
        {loading && !surface.ready && (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <div className="flex items-center gap-2 text-text-muted text-sm">
              <div className="w-2 h-2 bg-ci-yellow rounded-full animate-pulse" />
              Agent is building UI...
            </div>
            {jsonLog.length > 0 && (
              <p className="text-xs text-text-muted">
                {jsonLog.length} protocol message{jsonLog.length !== 1 ? "s" : ""} received
              </p>
            )}
          </div>
        )}

        {/* Rendered surface */}
        {surface.ready && (
          <div className="space-y-4">
            {currentQuery && (
              <div className="flex justify-end mb-4">
                <div className="bg-ci-yellow/10 border border-ci-yellow/20 rounded-2xl rounded-br-sm px-4 py-2 max-w-md">
                  <p className="text-sm text-ci-yellow">{currentQuery}</p>
                </div>
              </div>
            )}

            <div className="bg-surface-raised border border-border rounded-2xl rounded-bl-sm p-5">
              <ErrorBoundary>
                <A2UIRenderer surface={surface} onAction={submitAction} />
              </ErrorBoundary>
            </div>

            {showJson && <ProtocolLog messages={jsonLog} />}
          </div>
        )}
      </div>

      <ChatInput onSubmit={submitQuery} disabled={loading} />
    </div>
  );
}
