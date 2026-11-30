# Build and extend AgentBoard tools

A WebMCP tool is a browser-registered JavaScript operation. An agent discovers the name, description, input schema, and annotations through a browser or extension. Gemini uses those descriptions, the user's intent, and prior tool results to choose a call. For example, it can look up a task by title, reuse the ID returned by the search, and move the task with a second tool.

## Tool layout

The folders group code by feature. All 12 tools register in the same browser context.

```text
src/webmcp/WebMCPProvider.tsx
└── tools/
    ├── board/       filter_board, clear_board_filters
    ├── tasks/       get_tasks, get_task_details, create_task, update_task,
    │                update_task_status, assign_task
    ├── team/        get_team_members, get_team_workload
    ├── dashboard/   get_sprint_summary
    └── navigation/  navigate_to_page
```

Each file contains one tool. `toolNames.ts` stores the stable names. `schemas.ts` provides the public JSON Schemas and their Zod validators. JSON Schema is the tool's advertised argument contract. Zod checks the actual model-generated input at runtime, including extra fields and application-specific rules such as recognized assignees.

## Follow filter_board from call to screen

1. Open `src/webmcp/tools/board/filterBoard.tool.ts`. Its name is `toolNames.filterBoard`, and its description tells the caller that the tool replaces the entire visible filter set. The schema in `src/webmcp/schemas.ts` is a flat object with optional criteria, such as a `priority` enum and boolean `overdueOnly`.
2. `defineTool` in `src/webmcp/defineTool.ts` receives browser arguments. The Zod filter schema in `src/services/boardService.ts` verifies them. For a failed call, the browser receives `isError: true` with JSON containing a code and a human-readable message.
3. The handler passes valid filters to `replaceBoardFilters`. The service selects matching tasks, then updates the Zustand UI store. The handler navigates to `/board`, shows a toast, and returns the applied filters, count, and IDs. Sending `{}` clears all filters.
4. `src/pages/BoardPage.tsx` subscribes to the task and UI stores. It calls `filterTasks` and renders matching cards and counts. `src/components/board/BoardFilters.tsx` reads the same filter values for the controls and chips.
5. AgentBoard writes an execution record before returning the result. The hook passes the MCP-style text block through to the browser as a JSON-serializable response.

Use `get_tasks` for analysis and ID lookup. It applies the same predicate and leaves the visible filter state and route as they were. Use `filter_board` when the user asks to see tasks on the site. Their descriptions help Gemini choose between them.

## Registration and annotations

`src/webmcp/WebMCPProvider.tsx` calls `useWebMCP({ ...tool, enabled })` once per tool at the application root. The hook currently uses the following native lifecycle. Application code uses the hook so it handles native support detection and cleanup.

```ts
const registry = document.modelContext;
const lifecycle = new AbortController();

if (registry) {
  await registry.registerTool(
    {
      name: 'get_workshop_name',
      description: 'Read the name of this workshop.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
      async execute() {
        return { content: [{ type: 'text', text: 'AgentBoard' }] };
      },
    },
    { signal: lifecycle.signal },
  );
}

// When the registration is disabled or the component unmounts.
lifecycle.abort();
```

Registration and execution each have their own abort signal. The registration signal removes the tool on toggle-off or unmount. The execution signal lets a handler stop work before committing a change. The integration status comes from the hook’s registration results.

Set `readOnlyHint: true` for data queries and `false` for operations that change tasks, filters, or navigation. Use `untrustedContentHint: true` whenever task titles, descriptions, labels, or comparable user-provided data can be returned. These annotations are advisory. Runtime validation still applies, and deletion and reset are confirmation-based actions in the human UI. [Chrome JavaScript tool guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/webmcp/agentic-javascript-tools) · [WebMCP spec](https://webmachinelearning.github.io/webmcp/)

## Add your first tool

### 1–3. Choose the behavior and service

Add `get_overdue_tasks` to return incomplete tasks due before today. Reuse `getTasks({ overdueOnly: true })` from `src/services/boardService.ts`. Create `src/webmcp/tools/tasks/getOverdueTasks.tool.ts`.

### 4–9. Name the tool, describe it, validate, and return a result

Add this property to `toolNames` in `src/webmcp/toolNames.ts`, immediately after `getTasks`.

```ts
getOverdueTasks: 'get_overdue_tasks',
```

Paste this complete file. `emptySchema` advertises zero arguments and `emptyInput` rejects extra properties. `defineTool` validates the arguments, logs the call, and serializes the result.

```ts
import { getTasks } from '../../../services/boardService';
import { defineTool, success } from '../../defineTool';
import { emptyInput, emptySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export const getOverdueTasksTool = defineTool({
  name: toolNames.getOverdueTasks,
  description:
    'Read incomplete tasks due before today. Use for overdue counts or task IDs. Leaves board filters unchanged.',
  inputSchema: emptySchema,
  input: emptyInput,
  annotations: { readOnlyHint: true, untrustedContentHint: true },
  run() {
    const tasks = getTasks({ overdueOnly: true });
    return success(`Found ${tasks.length} overdue tasks.`, {
      tasks,
      matchingCount: tasks.length,
      matchingTaskIds: tasks.map(({ id }) => id),
    });
  },
});
```

### 10–14. Register and try it

Add this import to `src/webmcp/WebMCPProvider.tsx` with the other task imports.

```ts
import { getOverdueTasksTool } from './tools/tasks/getOverdueTasks.tool';
```

Add this entry immediately after `useRegisteredTool(getTasksTool, enabled)` in the `registrations` array.

```ts
useRegisteredTool(getOverdueTasksTool, enabled),
```

Run `npm run dev` and open the app in compatible Chrome. Refresh the browser after adding a hook. The WebMCP panel and Inspector should both show 13 tools. Reset the demo, then run `get_overdue_tasks` manually with `{}` and expect `DEV-002`, `DEV-005`, `DEV-007`, and `DEV-021`. Try the Gemini prompt “How many overdue tasks are there? Use the dedicated overdue-task tool.” The board stays as it was.

### 15. Test the new behavior

Create `src/tests/getOverdueTasks.test.ts`.

```ts
import { expect, it } from 'vitest';
import { replaceBoardFilters } from '../services/boardService';
import { useUIStore } from '../store/uiStore';
import { getOverdueTasksTool } from '../webmcp/tools/tasks/getOverdueTasks.tool';

it('returns overdue tasks without replacing board filters', async () => {
  replaceBoardFilters({ priority: 'HIGH' });
  const response = await getOverdueTasksTool.execute({}, { signal: new AbortController().signal });
  expect(JSON.parse(response.content[0].text ?? '{}')).toMatchObject({
    success: true,
    data: { matchingTaskIds: ['DEV-002', 'DEV-005', 'DEV-007', 'DEV-021'] },
  });
  expect(useUIStore.getState().filters).toEqual({ priority: 'HIGH' });
});
```

Run `npm run test -- src/tests/getOverdueTasks.test.ts`. The existing app suite asserts the 12-tool baseline. Once you register extensions for your workshop branch, update the baseline expectations in `src/tests/app.test.tsx` to your new tool count.

## Add a UI-changing tool

`sort_board` changes the order of cards within every column by priority or due date. Add a session-only `boardSort` field to the UI store. Put the comparator and sort action in the board service. In `BoardPage`, use that comparator on the filtered task list, and add a manual select that calls the same action as the tool. See the [complete workshop solution](WORKSHOP_EXERCISES.md#solution-3-sort_board) for each file and insertion point.
