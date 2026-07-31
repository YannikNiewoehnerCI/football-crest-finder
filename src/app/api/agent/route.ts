/**
 * A2UI streaming endpoint.
 *
 * Streams JSONL messages: createSurface → updateComponents → updateDataModel.
 * Each line is a complete A2UI v0.9.1 protocol message (plus the app-level
 * agentText extension for plain conversational answers).
 *
 * Because surfaces are created with sendDataModel: true, the client appends
 * its current surface data models to every request via `metadata.surfaces`
 * (client_data_model.json schema) — this transport's metadata facility.
 */

import { processQuery } from "@/lib/agent-llm";
import type { LayoutMode } from "@/lib/prompts/system-prompt";
import type {
  StreamMessage,
  ClientAction,
  ChatHistoryEntry,
  ActiveSurfaceInfo,
  ClientDataModelMetadata,
} from "@/lib/a2ui-types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json();
  const query: string = body.query || "";
  const action: ClientAction | null = body.action || null;
  const history: ChatHistoryEntry[] = Array.isArray(body.history) ? body.history : [];
  const layoutMode: LayoutMode = body.layoutMode === "free" ? "free" : "strict";

  const metadata: ClientDataModelMetadata | null =
    body.metadata && typeof body.metadata.surfaces === "object" ? body.metadata : null;
  const activeSurfaces: ActiveSurfaceInfo[] = metadata
    ? Object.entries(metadata.surfaces).map(([surfaceId, dataModel]) => ({
        surfaceId,
        dataModel: (dataModel ?? {}) as Record<string, unknown>,
      }))
    : [];

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      const send = (msg: StreamMessage) => {
        controller.enqueue(encoder.encode(JSON.stringify(msg) + "\n"));
      };

      try {
        await processQuery(query, action, history, activeSurfaces, send, layoutMode);
      } catch (err) {
        console.error("Stream error:", err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      // Standardized in A2UI v0.9.1; framing is JSONL (one message per line).
      "Content-Type": "application/a2ui+json",
      "Cache-Control": "no-cache",
      "Transfer-Encoding": "chunked",
    },
  });
}
