"use client";

import type { StreamMessage } from "@/lib/a2ui-types";

function getMessageType(msg: StreamMessage): string {
  if ("createSurface" in msg) return "createSurface";
  if ("updateComponents" in msg) return "updateComponents";
  if ("updateDataModel" in msg) return "updateDataModel";
  if ("agentText" in msg) return "agentText (app-level)";
  return "deleteSurface";
}

const typeColors: Record<string, string> = {
  createSurface: "text-green-400",
  updateComponents: "text-ci-yellow",
  updateDataModel: "text-purple-400",
  "agentText (app-level)": "text-sky-400",
  deleteSurface: "text-red-400",
};

export function ProtocolLog({ messages }: { messages: StreamMessage[] }) {
  if (messages.length === 0) return null;

  return (
    <details className="group" open>
      <summary className="text-xs text-text-muted cursor-pointer hover:text-text-secondary transition-colors">
        A2UI Protocol Log ({messages.length} messages)
      </summary>
      <div className="mt-2 space-y-2">
        {messages.map((msg, i) => {
          const type = getMessageType(msg);
          return (
            <div key={i} className="bg-surface border border-border rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-mono font-bold ${typeColors[type] || "text-text-muted"}`}>
                  {type}
                </span>
                <span className="text-xs text-text-muted">Message {i + 1}</span>
              </div>
              <pre className="text-xs text-ci-yellow/80 overflow-x-auto max-h-48 overflow-y-auto">
                {JSON.stringify(msg, null, 2)}
              </pre>
            </div>
          );
        })}
      </div>
    </details>
  );
}
