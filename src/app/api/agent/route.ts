/**
 * A2UI SSE streaming endpoint.
 *
 * Streams JSONL messages: createSurface → updateComponents → updateDataModel.
 * Each line is a complete A2UI v0.9 protocol message.
 */

import { processQuery } from "@/lib/agent-llm";
import type { A2UIMessage, ClientAction } from "@/lib/a2ui-types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json();
  const query: string = body.query || "";
  const action: ClientAction | null = body.action || null;

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      const send = (msg: A2UIMessage) => {
        controller.enqueue(encoder.encode(JSON.stringify(msg) + "\n"));
      };

      try {
        await processQuery(query, action, send);
      } catch (err) {
        console.error("Stream error:", err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache",
      "Transfer-Encoding": "chunked",
    },
  });
}
