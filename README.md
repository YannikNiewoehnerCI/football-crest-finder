# Football Crest Finder

An educational prototype demonstrating the **Agent-to-UI (A2UI) v0.9.1** protocol — where an AI agent returns declarative JSON describing a UI, and the client renders it natively without the AI writing a single line of code.

Built with Next.js, React, TypeScript, OpenAI GPT, and the API-Football API.

| Query results | Club detail view |
|---|---|
| ![Query results showing clubs with black and yellow colors](src/images/question.png) | ![Detail view for Alemannia Aachen with statistics](src/images/details.png) |

## The A2UI Concept

Traditional apps have hardcoded screens. A2UI flips this: **an agent decides what to show, and the client decides how to render it.**

```
User Query                    Agent (LLM + Tools)            Client (React)
─────────────                 ─────────────────              ──────────────
"clubs with black             1. Interprets query            Receives A2UI
 and yellow colors"    →      2. Calls search tools    →     protocol messages,
                              3. Gathers real data           renders native
                              4. Returns A2UI JSON           components
```

The agent never sends HTML or JSX — only **A2UI protocol messages**. The communication happens in three steps:

### Step 1: Create Surface

The agent initializes a rendering surface:

```json
{
  "version": "v0.9.1",
  "createSurface": {
    "surfaceId": "crest-finder",
    "catalogId": "football-crest-catalog",
    "sendDataModel": true
  }
}
```

### Step 2: Define UI Structure (Components)

The agent sends a **flat component graph** — no nesting, just ID references. This is the "blueprint" that describes which components exist and how they relate to each other:

```json
{
  "updateComponents": {
    "components": [
      {
        "id": "root",
        "component": "Column",
        "children": ["title", "club_list"]
      },
      {
        "id": "title",
        "component": "Text",
        "text": { "path": "/title" }
      },
      {
        "id": "club_list",
        "component": "Column",
        "children": { "componentId": "club_card", "path": "/clubs" }
      },
      {
        "id": "club_card",
        "component": "Card",
        "children": ["club_name", "club_logo"]
      },
      {
        "id": "club_name",
        "component": "Text",
        "text": { "path": "name" }
      },
      {
        "id": "club_logo",
        "component": "Image",
        "url": { "path": "logo" }
      }
    ]
  }
}
```

The `{ "path": "..." }` references are **data bindings** — they point to values in the data model (Step 3). Absolute paths (e.g. `/title`) reference the root of the data model, relative paths (e.g. `name`) resolve against the current list item context.

The template pattern `{ "componentId": "club_card", "path": "/clubs" }` tells the renderer: "for each item in `/clubs`, render a `club_card` component."

### Step 3: Deliver Data (Data Model)

The agent sends the actual data separately from the UI structure:

```json
{
  "updateDataModel": {
    "value": {
      "title": "Black and Yellow Crests",
      "clubs": [
        {
          "name": "Borussia Dortmund",
          "logo": "https://...",
          "colors": ["black", "yellow"]
        },
        {
          "name": "Alemannia Aachen",
          "logo": "https://...",
          "colors": ["black", "yellow"]
        }
      ]
    }
  }
}
```

This separation of **structure** and **data** is a core principle of A2UI. The same component graph could render completely different data, and the same data could be displayed with a different component layout.

## How It Works End-to-End

1. **User** types a prompt (e.g. "clubs with black and yellow colors")
2. **Frontend** sends the query to the Next.js API route via POST
3. **Agent** (server-side) passes the query to the LLM with available tools
4. **LLM** decides which tools to call (e.g. `search_by_color` with `["black", "yellow"]`)
5. **Agent** executes the tool against the football API / local color database
6. **LLM** receives the tool results and generates structured A2UI JSON
7. **Agent** splits the JSON into protocol messages and streams them as JSONL
8. **Frontend** receives the messages and renders native React components

The frontend never knows in advance what the response will look like. The entire UI structure is determined at runtime by the LLM.

## Architecture

```
┌──────────────────────────────────────────────────┐
│  Client (React)                                  │
│  ┌───────────┐  ┌────────────┐  ┌─────────────┐ │
│  │ ChatInput │→ │ A2UI       │→ │ Component   │ │
│  │ + Surface │  │ Renderer   │  │ Registry    │ │
│  │ Store     │  │ (resolvers)│  │ (13 types)  │ │
│  └───────────┘  └────────────┘  └─────────────┘ │
│       │              ▲                           │
│       │              │ JSONL stream              │
│       ▼              │                           │
│  ┌───────────────────────┐                       │
│  │ POST /api/agent       │                       │
│  └───────────────────────┘                       │
└──────────────┬───────────────────────────────────┘
               │
┌──────────────▼───────────────────────────────────┐
│  Agent (Server-side)                             │
│  ┌──────────┐  ┌───────────┐  ┌───────────────┐ │
│  │ LLM      │→ │ Tool      │→ │ Football API  │ │
│  │ (OpenAI) │  │ Handlers  │  │ + Color DB    │ │
│  └──────────┘  └───────────┘  └───────────────┘ │
│       │                             │            │
│       ▼                             │            │
│  Generates A2UI JSON ◄──────────────┘            │
│  (components + dataModel)                        │
└──────────────────────────────────────────────────┘
```

## Component Catalog

The renderer supports these A2UI component types:

| Component | Description |
|---|---|
| `Column` | Vertical layout with children |
| `Row` | Horizontal layout with alignment/justify options |
| `Card` | Styled container with border and hover effect |
| `Text` | Text display with variants: h1–h5, body, caption |
| `Image` | Image with variants: icon, avatar, smallFeature, mediumFeature, header |
| `Button` | Clickable with variants: primary, default, borderless; fires events |
| `Divider` | Horizontal separator |
| `Icon` | SVG icons (search, heart, star, filter, info) |
| `TextField` | Text input with label and placeholder |
| `ChoicePicker` | Selection chips/pills |
| `BarChart` | Horizontal bar chart for statistics |
| `StatCard` | Single metric display (label, value, subtitle) |
| `FormStreak` | Recent match form as colored dots (W/D/L) |

## Key Files

| File | Role |
|---|---|
| `src/lib/a2ui-types.ts` | **The protocol** — A2UI v0.9.1 message types and component interfaces |
| `src/lib/prompts/system-prompt.ts` | **The instructions** — system prompt and detail view template |
| `src/lib/agent-llm.ts` | **The brain** — LLM orchestration, tool calling loop, A2UI message emission |
| `src/lib/football-api.ts` | **The data** — API-Football client for teams, venues, and statistics |
| `src/lib/club-colors.ts` | **The colors** — local database for crest/kit color search |
| `src/lib/component-registry.ts` | **The registry** — maps component type names to React renderers |
| `src/lib/a2ui-data-model.ts` | **The state** — reactive data model with JSON Pointer (RFC 6901) resolution |
| `src/lib/a2ui-surface-store.ts` | **The store** — React hook managing surface state from protocol messages |
| `src/components/a2ui-renderer.tsx` | **The bridge** — recursive renderer with scope-aware data resolvers |
| `src/components/a2ui/*.tsx` | **The look** — 13 React components that render each A2UI type |
| `src/hooks/use-agent-stream.ts` | **The stream** — JSONL streaming hook with abort support |
| `src/components/chat-input.tsx` | **The input** — chat input form component |
| `src/components/protocol-log.tsx` | **The debug** — protocol message inspector |
| `src/app/page.tsx` | **The page** — main UI composing all components |
| `src/app/api/agent/route.ts` | **The transport** — JSONL streaming endpoint |

## Setup

### Prerequisites

- Node.js 20.19+ or 22+
- An OpenAI API key ([platform.openai.com](https://platform.openai.com/api-keys))
- An API-Football key ([api-football.com](https://www.api-football.com/)) — free tier, 100 requests/day

### Install and Run

```bash
npm install
```

Add your API keys to `.env.local`:

```
OPENAI_API_KEY=your-key-here
OPENAI_MODEL=gpt-4o-mini
API_FOOTBALL_KEY=your-key-here
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and try queries like:
- "Show me clubs with red and white crests"
- "Clubs with black and yellow colors"
- "German football clubs"
- "Search for Alemannia Aachen"

Clicking "View Details" on a club card triggers a second agent call that fetches season statistics and renders a detail view with charts and stadium info.

### Notes

- Club data comes from the API-Football API (season 2024/25), not from the LLM — this prevents hallucinations
- The color database covers Bundesliga, 2. Bundesliga, 3. Liga, Premier League, La Liga, Serie A, Ligue 1, Eredivisie, and Primeira Liga
- `gpt-4o-mini` is the default model; set `OPENAI_MODEL=gpt-4o` for better results with complex queries
- The architecture is not tied to OpenAI — any LLM that supports function calling and JSON output (e.g. Claude, Gemini, Llama) could be used as the agent backend
- API-Football free tier: 100 requests/day

## Learn More

- [A2UI Protocol](https://a2ui.org/) — the official specification by Google
- [A2UI on GitHub](https://github.com/a2ui-project/a2ui) — spec and reference implementation (Google + community, Apache 2.0)
