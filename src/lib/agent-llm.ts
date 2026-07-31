/**
 * LLM-powered Agent — emits A2UI v0.9.1 protocol messages.
 *
 * The LLM outputs a single JSON with `components` (flat graph) and
 * `dataModel` (separate data). The server splits this into proper
 * A2UI messages: createSurface → updateComponents → updateDataModel.
 */

import OpenAI from "openai";
import type {
  ChatCompletionTool,
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";
import type { A2UIMessage, StreamMessage, ClientAction, ChatHistoryEntry, ActiveSurfaceInfo } from "./a2ui-types";
import { getLeagueTeams, searchTeams, getTeamStatistics } from "./football-api";
import { searchByColor, searchByCountry, searchByLeague } from "./club-colors";
import { getCurrentWeather } from "./weather-api";
import { buildSystemPrompt, buildDetailPrompt, type LayoutMode } from "./prompts/system-prompt";

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const CURRENT_SEASON = 2024;
const CATALOG_ID = "football-crest-catalog";
const MAX_TOOL_ROUNDS = 5;

/**
 * Each response gets its own surface. A2UI surfaces are addressable by ID,
 * so multiple surfaces can coexist — earlier views in the chat stay alive
 * instead of being replaced.
 */
let surfaceCounter = 0;
function newSurfaceId(): string {
  return `crest-finder-${Date.now().toString(36)}-${++surfaceCounter}`;
}

// -- Tools ------------------------------------------------------------------

const tools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_league_teams",
      description:
        "Get all teams in a football league for the 2024/25 season. " +
        "Returns team names, logo URLs, country, venue (name, city, capacity, image URL, address). " +
        "League IDs: 78=Bundesliga, 79=2.Bundesliga, 80=3.Liga, " +
        "39=Premier League, 40=Championship, " +
        "140=La Liga, 141=Segunda, 135=Serie A, 136=Serie B, " +
        "61=Ligue 1, 62=Ligue 2, 88=Eredivisie, 94=Primeira Liga, " +
        "2=Champions League, 3=Europa League, 848=Conference League. " +
        "You can call this multiple times for different leagues.",
      parameters: {
        type: "object",
        properties: {
          league_id: {
            type: "number",
            description: "The league ID, e.g. 78 for Bundesliga",
          },
        },
        required: ["league_id"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_teams",
      description:
        "Search for football teams by name (partial match). Returns matching teams with logo URL, country, and full venue info (name, city, capacity, stadium image URL, address).",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "Team name to search for" },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_by_color",
      description:
        "Search for football clubs by crest/kit color. Returns clubs whose colors match ALL provided colors. " +
        "Available colors: red, blue, white, black, yellow, green, gold, orange, purple, navy, maroon, claret, sky blue, brown, pink. " +
        "Covers Bundesliga, 2. Bundesliga, 3. Liga, Premier League, La Liga, Serie A, Ligue 1, Eredivisie, Primeira Liga.",
      parameters: {
        type: "object",
        properties: {
          colors: {
            type: "array",
            items: { type: "string" },
            description: 'Colors to search for, e.g. ["red", "white"]',
          },
        },
        required: ["colors"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_by_country",
      description: "Search clubs by country from the color database. Returns club names, colors, and hex values.",
      parameters: {
        type: "object",
        properties: {
          country: { type: "string", description: "Country name, e.g. 'Germany'" },
        },
        required: ["country"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_by_league",
      description: "Search clubs by league name from the color database. Returns club names, colors, and hex values.",
      parameters: {
        type: "object",
        properties: {
          league: { type: "string", description: "League name, e.g. 'Bundesliga'" },
        },
        required: ["league"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_weather",
      description:
        "Get the current weather and today's forecast for a city (temperature, conditions, wind, precipitation probability). " +
        "Use this for conversational weather questions — answer with responseType 'text' afterwards.",
      parameters: {
        type: "object",
        properties: {
          city: { type: "string", description: "City name, e.g. 'Aachen'" },
        },
        required: ["city"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_team_stats",
      description:
        "Get season statistics for a specific team in a league. " +
        "Returns wins, draws, losses, goals scored/conceded, recent form (string like 'WWDLW'), " +
        "clean sheets, biggest win/loss streaks. Requires team_id AND league_id.",
      parameters: {
        type: "object",
        properties: {
          team_id: { type: "number", description: "Team ID from the API" },
          league_id: {
            type: "number",
            description: "League ID (78=Bundesliga, 39=PL, 140=La Liga, 135=Serie A, 61=Ligue 1, etc.)",
          },
        },
        required: ["team_id", "league_id"],
      },
    },
  },
];

// -- Tool handler map -------------------------------------------------------

const toolHandlers: Record<string, (args: Record<string, unknown>) => Promise<string>> = {
  get_league_teams: (args) =>
    getLeagueTeams(Number(args.league_id), CURRENT_SEASON).then(JSON.stringify),
  search_teams: (args) =>
    searchTeams(String(args.name)).then(JSON.stringify),
  search_by_color: (args) =>
    Promise.resolve(JSON.stringify(searchByColor(args.colors as string[]))),
  search_by_country: (args) =>
    Promise.resolve(JSON.stringify(searchByCountry(String(args.country)))),
  search_by_league: (args) =>
    Promise.resolve(JSON.stringify(searchByLeague(String(args.league)))),
  get_team_stats: (args) =>
    getTeamStatistics(Number(args.team_id), Number(args.league_id), CURRENT_SEASON).then(JSON.stringify),
  get_weather: (args) =>
    getCurrentWeather(String(args.city)).then(JSON.stringify),
};

async function executeTool(name: string, args: Record<string, unknown>): Promise<string> {
  const handler = toolHandlers[name];
  if (!handler) return JSON.stringify({ error: `Unknown tool: ${name}` });

  try {
    return await handler(args);
  } catch (err) {
    return JSON.stringify({ error: String(err) });
  }
}

// -- Error surface ----------------------------------------------------------

function errorMessages(message: string, surfaceId: string): A2UIMessage[] {
  return [
    {
      version: "v0.9.1",
      createSurface: { surfaceId, catalogId: CATALOG_ID },
    },
    {
      version: "v0.9.1",
      updateComponents: {
        surfaceId,
        components: [
          { id: "root", component: "Column", children: ["err_title", "err_msg"] },
          { id: "err_title", component: "Text", text: "Configuration Required", variant: "h2" },
          { id: "err_msg", component: "Text", text: message, variant: "body" },
        ],
      },
    },
  ];
}

// -- Main entry point -------------------------------------------------------

export async function processQuery(
  query: string,
  action: ClientAction | null,
  history: ChatHistoryEntry[],
  activeSurfaces: ActiveSurfaceInfo[],
  send: (msg: StreamMessage) => void,
  layoutMode: LayoutMode = "strict"
): Promise<void> {
  const surfaceId = newSurfaceId();

  if (!process.env.OPENAI_API_KEY) {
    for (const m of errorMessages("Please set OPENAI_API_KEY in .env.local", surfaceId)) send(m);
    return;
  }
  if (!process.env.API_FOOTBALL_KEY) {
    for (const m of errorMessages("Please set API_FOOTBALL_KEY in .env.local — register free at api-football.com", surfaceId)) send(m);
    return;
  }

  try {
    const userMessage = action
      ? buildDetailPrompt(action.action.name, action.action.context, layoutMode)
      : query;

    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: buildSystemPrompt(layoutMode) },
      ...history.slice(-10).map((h): ChatCompletionMessageParam => ({
        role: h.role,
        content: h.content,
      })),
    ];

    // Tell the model which surfaces are on screen and updatable.
    if (activeSurfaces.length > 0) {
      const listing = activeSurfaces
        .map((s) => `- surfaceId "${s.surfaceId}", current dataModel: ${JSON.stringify(s.dataModel).slice(0, 6000)}`)
        .join("\n");
      messages.push({
        role: "system",
        content: `ACTIVE SURFACES (may be updated in place with responseType "update"):\n${listing}`,
      });
    }

    messages.push({ role: "user", content: userMessage });

    const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    const openai = getOpenAI();
    // Strict mode favors reproducible layouts; free mode trades that for
    // variance — the temperature is the main lever besides the prompt.
    const temperature = layoutMode === "free" ? 0.9 : 0.3;

    // Phase 1: Tool calling loop
    let response = await openai.chat.completions.create({
      model,
      messages,
      tools,
      temperature,
    });

    let message = response.choices[0]?.message;
    if (!message) throw new Error("Empty response from OpenAI");

    let rounds = 0;
    while (message.tool_calls && message.tool_calls.length > 0 && rounds < MAX_TOOL_ROUNDS) {
      rounds++;
      const toolCalls = message.tool_calls.filter(
        (tc): tc is Extract<typeof tc, { type: "function" }> => tc.type === "function"
      );
      console.log(
        `[Agent] Tool call round ${rounds}:`,
        toolCalls.map((tc) => `${tc.function.name}(${tc.function.arguments})`).join(", ")
      );

      messages.push(message);

      const toolResults = await Promise.all(
        toolCalls.map(async (toolCall) => {
          const args = JSON.parse(toolCall.function.arguments);
          const result = await executeTool(toolCall.function.name, args);
          return {
            role: "tool" as const,
            tool_call_id: toolCall.id,
            content: result,
          };
        })
      );

      messages.push(...toolResults);

      const isLastRound = rounds >= MAX_TOOL_ROUNDS - 1;
      response = await openai.chat.completions.create({
        model,
        messages,
        ...(isLastRound ? {} : { tools }),
        temperature,
      });

      message = response.choices[0]?.message;
      if (!message) throw new Error("Empty response from OpenAI");
    }

    // Phase 2: Get final JSON
    let content = message.content;

    if (!content) {
      messages.push({
        role: "user",
        content:
          'Now build the JSON response from the data. Return ONLY the JSON object — either {"responseType": "text", "text": ...} or {"responseType": "ui", "components": [...], "dataModel": {...}}.',
      });

      const finalResponse = await openai.chat.completions.create({
        model,
        messages,
        temperature,
        response_format: { type: "json_object" },
      });

      content = finalResponse.choices[0]?.message?.content;
    }

    if (!content) throw new Error("No content in final response");

    // Parse the response. Two shapes are possible: a plain text answer
    // or an A2UI payload (components + dataModel).
    const cleaned = content
      .replace(/^```(?:json)?\s*\n?/i, "")
      .replace(/\n?```\s*$/i, "")
      .trim();

    let parsed: {
      responseType?: string;
      text?: string;
      surfaceId?: string;
      note?: string;
      components?: Array<{ id: string; component: string; [k: string]: unknown }>;
      dataModel?: Record<string, unknown>;
    };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      // Model ignored the JSON contract — treat the raw content as a text answer.
      send({ version: "v0.9.1", agentText: { text: cleaned } });
      return;
    }

    if (parsed.responseType === "text" || (typeof parsed.text === "string" && !parsed.components)) {
      send({ version: "v0.9.1", agentText: { text: parsed.text ?? "" } });
      return;
    }

    // Explicit dismissal of a rendered view — the fourth protocol message.
    if (parsed.responseType === "delete" && typeof parsed.surfaceId === "string") {
      const target = parsed.surfaceId;
      const known = activeSurfaces.some((s) => s.surfaceId === target);
      if (known) {
        send({ version: "v0.9.1", deleteSurface: { surfaceId: target } });
        if (parsed.note) {
          send({ version: "v0.9.1", agentText: { text: parsed.note } });
        }
      } else {
        send({
          version: "v0.9.1",
          agentText: { text: parsed.note || "I couldn't find the view to close — please try again." },
        });
      }
      return;
    }

    // In-place update of an existing surface — no createSurface, the
    // messages target the surface that is already rendered.
    if (parsed.responseType === "update" && typeof parsed.surfaceId === "string") {
      const target = parsed.surfaceId;
      const known = activeSurfaces.some((s) => s.surfaceId === target);
      if (known) {
        if (Array.isArray(parsed.components) && parsed.components.length > 0) {
          send({
            version: "v0.9.1",
            updateComponents: { surfaceId: target, components: parsed.components },
          });
        }
        if (parsed.dataModel) {
          send({
            version: "v0.9.1",
            updateDataModel: { surfaceId: target, value: parsed.dataModel },
          });
        }
        if (parsed.note) {
          send({ version: "v0.9.1", agentText: { text: parsed.note } });
        }
        return;
      }
      // Unknown target: fall through and render as a new surface if possible.
      if (!Array.isArray(parsed.components) || parsed.components.length === 0) {
        send({
          version: "v0.9.1",
          agentText: { text: parsed.note || "I couldn't find the view to update — please try again." },
        });
        return;
      }
    }

    if (!Array.isArray(parsed.components)) {
      throw new Error("Response has neither text nor components");
    }

    // Ensure root exists
    if (!parsed.components.some((c) => c.id === "root")) {
      parsed.components.unshift({
        id: "root",
        component: "Column",
        children: parsed.components.filter((c) => c.id !== "root").map((c) => c.id),
      });
    }

    // Emit A2UI protocol messages
    send({
      version: "v0.9.1",
      createSurface: {
        surfaceId,
        catalogId: CATALOG_ID,
        sendDataModel: true,
      },
    });

    send({
      version: "v0.9.1",
      updateComponents: {
        surfaceId,
        components: parsed.components,
      },
    });

    if (parsed.dataModel) {
      send({
        version: "v0.9.1",
        updateDataModel: {
          surfaceId,
          value: parsed.dataModel,
        },
      });
    }
  } catch (error) {
    console.error("LLM agent error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    for (const m of errorMessages(`Something went wrong: ${msg}`, surfaceId)) send(m);
  }
}
