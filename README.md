# AgentBoard

> **Workshop start branch:** `create_task` is intentionally removed, so the app registers **11 tools**. Rebuild it live with [docs/LIVE_CODING.md](docs/LIVE_CODING.md). The finished version is on `main`.

**One workspace. Humans and AI agents working together.**

AgentBoard is a browser-local task manager for a technical workshop. The same application services power the Kanban board, task editor, dashboard, and 12 native WebMCP tools.

- **Board** at `/board` has To Do, In Progress, In Review, and Done. Create and move tasks with a pointer or keyboard, change priority and owner, and combine filters.
- **Task details** at `/tasks/:taskId` edits the full task and displays timestamps. Deletion requires confirmation.
- **Dashboard** at `/dashboard` tracks sprint metrics, status and priority distributions, and team workloads.
- **WebMCP panel** shows browser support, actual registrations, and the latest 100 calls. Use the toggle to remove and restore tool registrations.
- **Reset demo data** restores 24 sample tasks, clears filters and tool history, and resets the ID counter after confirmation.

## Run locally

Use Node 22.22.2+ on Node 22, 24.15.0+ on Node 24, or 26+. Development used Node **24.22.3** and npm **10.8.2**.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. AgentBoard needs no backend because React and the shared task services run inside the browser, and the state persists per origin in LocalStorage. The external Inspector handles all Gemini interactions.

```sh
npm run test
npm run lint
npm run build
npm run preview
```

`npm run test:watch` starts Vitest in watch mode. `npm run format:check` verifies formatting. If you host the production build, configure the host to serve `index.html` for client-side routes.

## WebMCP and MCP

Model Context Protocol (MCP) defines how clients discover and call tools from MCP servers. Web Model Context Protocol (WebMCP) is an experimental browser API that lets web pages expose structured operations from the current document. Agents can use those operations while a person sees changes in the same tab. [MCP spec](https://modelcontextprotocol.io/specification/) · [WebMCP spec](https://webmachinelearning.github.io/webmcp/)

### Enable Chrome and the Inspector

1. Use a compatible Chrome build. Native testing used Chrome **158.0.8127.89** on Windows. This guide uses the object-argument API documented for Chrome 155 and later.
2. Open `chrome://flags/#enable-webmcp-testing`, set **WebMCP for testing** to **Enabled**, and relaunch Chrome.
3. Open AgentBoard on localhost in a top-level tab. The app's **WebMCP** panel should show **12 / 12** registered tools.
4. Install **WebMCP – Model Context Tool Inspector**. Keep AgentBoard active and open the extension side panel to discover its tools. [Chrome setup](https://developer.chrome.com/docs/ai/webmcp) · [Inspector listing](https://chromewebstore.google.com/detail/webmcp-model-context-tool/gbpdfapgefenggkahomfgkhfehlcenpd)
5. For a manual call, select `filter_board`, enter `{"priority":"HIGH","status":"TODO"}`, and execute. After a reset, three cards appear. Check the execution log for the arguments and result.
6. For natural language, create a Gemini API key in Google AI Studio and enter it in the extension’s Gemini settings. Choose a model available to your key that supports function calling. Ask “Show high-priority tasks in To Do on the visible Kanban board.” [Gemini API keys](https://ai.google.dev/gemini-api/docs/api-key) · [Chrome Inspector instructions](https://developer.chrome.com/docs/ai/webmcp#imitate-an-agent-to-test-your-tools)

### Available tools

| Tool                  | Purpose                                                                      |
| --------------------- | ---------------------------------------------------------------------------- |
| `get_tasks`           | Read matching task records and IDs.                                          |
| `filter_board`        | Open the board and replace its visible filters. An empty object clears them. |
| `clear_board_filters` | Open the board and restore all cards.                                        |
| `get_task_details`    | Read one task record.                                                        |
| `create_task`         | Create a task and return whether it matches the active filters.              |
| `update_task`         | Update the supplied task fields.                                             |
| `update_task_status`  | Move one task and return its previous status.                                |
| `assign_task`         | Assign or unassign one task.                                                 |
| `get_team_members`    | Read team member IDs, names, and roles.                                      |
| `get_team_workload`   | Read each team member’s workload and counts by status.                       |
| `get_sprint_summary`  | Read the same statistics the dashboard renders.                              |
| `navigate_to_page`    | Open the board, dashboard, or a task details page.                           |

Filter criteria combine with AND. Use `UNASSIGNED` to select or clear an assignee and `NONE` to clear a due date. Set dates as `YYYY-MM-DD`. An incomplete task is overdue if its due date precedes the browser’s local calendar date.

## Architecture

```mermaid
flowchart LR
  UI[React UI] --> Services[Shared services]
  Inspector[Inspector and Gemini] --> WebMCP[Native browser WebMCP]
  WebMCP --> Tools[Tools and runtime validation]
  Tools --> Services
  Services --> Tasks[Zustand task store]
  Services --> Filters[Zustand UI store]
  Tasks --> LocalStorage
  Tasks --> UI
  Filters --> UI
```

```mermaid
sequenceDiagram
  participant I as Inspector
  participant W as Native WebMCP
  participant T as Tool
  participant S as Shared services and stores
  participant R as React
  I->>W: Execute filter_board
  W->>T: Pass structured arguments
  T->>T: Validate input with Zod
  T->>S: Replace filters
  S-->>R: Update board controls and cards
  T-->>W: Log and return structured result
  W-->>I: Return result
```

| Directory                                | Contents                                                           |
| ---------------------------------------- | ------------------------------------------------------------------ |
| `src/app`, `src/pages`, `src/components` | Routes, screens, and components                                    |
| `src/models`, `src/data`                 | TypeScript models and JSON seed data                               |
| `src/services`, `src/store`              | Shared operations, validation, persistence, and UI state           |
| `src/webmcp`                             | Tool definitions, schemas, registration, status, and execution log |
| `src/tests`                              | Service, tool, and React component tests                           |
| `docs`                                   | Architecture, tutorials, prompts, exercises, and troubleshooting   |

The tested lockfile uses React **19.3.1**, TypeScript **6.0.3**, Vite **8.4.0**, Material UI **9.6.0**, Zustand **5.1.0**, React Router **8.5.3**, dnd-kit Core **6.3.1**, Zod **4.6.7**, Vitest **5.1.2**, React Testing Library **16.3.3**, ESLint **10.16.0**, Prettier **3.10.1**, `use-webmcp-tool` **0.4.0**, and `webmcp-types` **0.2.1**.

### Add a tool

1. Identify the shared service the tool will call.
2. Add a tool name to `src/webmcp/toolNames.ts` and a tool file under `src/webmcp/tools/`.
3. Supply the name, description, JSON Schema, Zod validator, and annotations to `defineTool`. Call the service in `run` and return `success(message, data)`.
4. Add a `useRegisteredTool` entry in `src/webmcp/WebMCPProvider.tsx`. This calls the Chrome-maintained React hook and uses its AbortSignal lifecycle.
5. Test the handler, refresh Chrome, confirm registration, and try a manual call and a Gemini prompt.

See the [working overdue tool tutorial](docs/WEBMCP_GUIDE.md#add-your-first-tool) and [visible board sorting exercise](docs/WORKSHOP_EXERCISES.md#solution-3-sort_board).

## Demo and compatibility

Reset the demo and open Dashboard. Ask Gemini to **find** high-priority To Do tasks, then to **filter the actual board** for them. Compare the returned data with the visible cards, chips, and counts. Open the execution log and try the workload-based assignment scenario. [All 12 demo scenarios](docs/DEMO_PROMPTS.md)

AgentBoard uses native `document.modelContext` when Chrome exposes it. The manual workflow also runs in browsers without WebMCP. WebMCP remains experimental, and other browser builds need separate verification. The app stores no Gemini credentials.

Native Chrome verification covered discovery and execution of all 12 tools, including error responses, visible filtering, SPA navigation, and toggle cleanup. The Inspector extension and Gemini workflow are awaiting a live check using the [verification checklist](docs/TROUBLESHOOTING.md#inspector-and-gemini-verification-checklist).

- [Architecture and execution flow](docs/ARCHITECTURE.md)
- [WebMCP tutorial and registration](docs/WEBMCP_GUIDE.md)
- [Workshop prompts](docs/DEMO_PROMPTS.md)
- [15-minute exercises](docs/WORKSHOP_EXERCISES.md)
- [Live coding `create_task` from the `workshop-start` branch](docs/LIVE_CODING.md)
- [Troubleshooting and native and Inspector verification](docs/TROUBLESHOOTING.md)

## Official references

- [Chrome WebMCP overview](https://developer.chrome.com/docs/ai/webmcp)
- [Chrome imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
- [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates)
- [Chrome JavaScript tool guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools)
- [WebMCP specification](https://webmachinelearning.github.io/webmcp/)
- [Chrome React hook](https://github.com/GoogleChromeLabs/use-webmcp-tool)
