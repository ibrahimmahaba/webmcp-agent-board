# AgentBoard architecture

The app runs in one browser tab. React renders the current Zustand state, React Router controls the route, and the browser persists task records in LocalStorage.

```mermaid
flowchart LR
  Human --> UI[React pages and controls]
  Agent[Gemini in the Inspector] --> Browser[Native WebMCP API]
  Browser --> Tools[WebMCP tool definitions]
  Tools --> Validate[Runtime validation and execution log]
  UI --> Services[Shared application services]
  Validate --> Services
  Services --> Tasks[Zustand task store]
  Services --> State[Zustand UI store]
  Tasks --> Storage[Versioned LocalStorage]
  Tasks --> UI
  State --> UI
  Tools --> Router[React Router]
  Router --> UI
```

| Layer                  | Responsibility                                                                                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pages                  | `BoardPage` renders the Kanban workspace, `TaskDetailsPage` edits one record, and `DashboardPage` derives sprint statistics and workload.                                                             |
| Components             | Cards, filters, forms, confirmations, and panels render state and send user actions to services. dnd-kit translates drags into status updates.                                                        |
| Services               | Task services enforce validation and own mutations. The board service selects matching tasks and changes visible filters. Team and dashboard functions calculate reports from the supplied task list. |
| Task store             | Holds task records and the next ID counter. Reads and validates `agentboard.tasks.v1` at startup and saves the snapshot on changes.                                                                   |
| UI store               | Holds transient filters, notifications, card highlights, the integration toggle, and the latest 100 executions.                                                                                       |
| Tool definitions       | Describe discoverable names, input schemas, and behavior. Each tool delegates to services and returns a concise message with structured data.                                                         |
| Registration           | The provider calls the React WebMCP hook for all tools and stays mounted across routes. The hook owns browser detection, status, errors, and AbortSignal cleanup.                                     |
| Validation and logging | `defineTool` validates inputs with Zod, handles errors, and logs arguments, duration, and results. Shared task services enforce their own validation for both entry points.                           |

## Filtering from the Inspector

```mermaid
sequenceDiagram
  actor User
  participant Gemini
  participant Inspector as WebMCP Inspector
  participant Browser as Native WebMCP
  participant Tool as filter_board
  participant Validation as Zod validation
  participant Service as Board service
  participant Store as Zustand UI store
  participant Router as React Router
  participant Board as React Kanban board
  User->>Gemini: Show high-priority To Do tasks on the board
  Gemini->>Inspector: Request filter_board with priority HIGH and status TODO
  Inspector->>Browser: Execute the registered tool
  Browser->>Tool: Pass structured arguments
  Tool->>Validation: Validate the input
  Validation-->>Tool: Valid filters
  Tool->>Service: Replace the board filters
  Service->>Store: Set the complete filter set
  Tool->>Router: Open /board if needed
  Store-->>Board: Notify subscribers
  Router-->>Board: Show the board
  Board->>Service: Select tasks with the shared predicate
  Tool-->>Browser: Return applied filters, count, and task IDs
  Browser-->>Inspector: Return the tool result
  Inspector-->>Gemini: Supply the result
  Gemini-->>User: Summarize the filtered board
```

The manual toolbar calls `changeBoardFilter` to change one field and keep other valid selections. That function calls `replaceBoardFilters`, which is also the service called by `filter_board`. The board and `get_tasks` share `filterTasks`. A tool result summarizes the committed state and React renders the new cards, chips, controls, and counts after the store change.

## Persistence and updates

The seed data stores due-date offsets in days. First launch and **Reset demo data** convert them into local calendar dates. The resulting dates and task IDs persist across ordinary refreshes. An invalid snapshot falls back to the seed, and the counter stays above existing IDs. Reset restores the original sequence and clears session filters and execution history.

All task mutations commit synchronously in the active tab. An open task form follows external updates to untouched fields and saves only fields edited in the form. Simultaneous changes to the same field resolve in the order committed. Each browser profile and origin has its own state. Separate tabs read the saved snapshot on load and have independent in-memory state.

[WebMCP guide](WEBMCP_GUIDE.md) · [Troubleshooting](TROUBLESHOOTING.md)
