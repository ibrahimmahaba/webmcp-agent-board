# 15-minute hands-on workshop

Start with a working AgentBoard checkout. Ideally, preconfigure Chrome's WebMCP flag and the Inspector. Open the app, reset the demo data, and verify 12 registrations. The exercise tools are implemented during the workshop.

## Exercise 1 · Inspect a query tool · 3 minutes

**Goal** Trace one call from the schema to a meaningful result.

1. Open `src/webmcp/tools/tasks/getTasks.tool.ts`. Identify the name, description, schema, Zod input, annotations, and the `run` handler.
2. Follow `getTasks` into `src/services/boardService.ts` and find the predicate shared with the board.
3. Run the tool manually with `{"status":"TODO","priority":"HIGH"}`.
4. Compare the result and the visible board. Try “Find high-priority To Do tasks” in the Inspector.

**Expected** The result contains three task IDs. The active board filters stay as they were.

## Exercise 2 · Create a read-only tool · 5 minutes

**Goal** Reuse an existing service and register a tool.

1. Create `src/webmcp/tools/tasks/getOverdueTasks.tool.ts`. Start from the shape of `getTasksTool`.
2. Replace its input with `emptyInput` and `emptySchema`. Use a new tool name and describe the local overdue rule.
3. Replace the query input with `getTasks({ overdueOnly: true })`. Return the matching count and IDs with `success`.
4. Add the tool name and registration, refresh, and manually call the new tool with `{}`.
5. Try “Use the dedicated tool to show me the IDs of overdue tasks.”

**Expected** Four task IDs after reset, with the 13th tool visible and the filters unchanged.

## Exercise 3 · Sort the visible board · 7 minutes

**Goal** Share a visible UI action between an agent and a manual control.

1. Add a `boardSort` state field to `src/store/uiStore.ts`. Use the modes `DEFAULT`, `PRIORITY`, and `DUE_DATE`.
2. In `src/services/boardService.ts`, implement `sortBoardTasks` and `setBoardSort`. Clone before sorting and keep undated tasks last.
3. Use `sortBoardTasks` in `src/pages/BoardPage.tsx` after filtering. Add a **Sort tasks** select that calls `setBoardSort`.
4. Add `sortBoard.tool.ts` under `src/webmcp/tools/board/`. Use a required `sort` enum. Have the tool open the board and call `setBoardSort`.
5. Register the tool and try “Sort the visible board by due date.” Then use the manual select to change the order again.

**Expected** The control changes with the tool. Each column shows dated tasks earliest-first. Filtering and task records are preserved.

## Solutions

### Solution 1

`get_tasks` advertises `boardQuerySchema`, validates with `boardQueryInput`, and calls `getTasks`. The service delegates to `filterTasks`. The reset seed yields `DEV-001`, `DEV-005`, and `DEV-009`.

### Solution 2

Follow the [working get_overdue_tasks implementation and test](WEBMCP_GUIDE.md#add-your-first-tool).

### Solution 3. sort_board

**Model and store.** Add these exports to the end of `src/models/board-filters.ts`.

```ts
export const boardSorts = ['DEFAULT', 'PRIORITY', 'DUE_DATE'] as const;
export type BoardSort = (typeof boardSorts)[number];
```

In `src/store/uiStore.ts`, update the model import to `import type { BoardFilters, BoardSort } from '../models/board-filters';`, add `boardSort: BoardSort;` immediately after `filters` in `UIState`, and add `boardSort: 'DEFAULT',` immediately after `filters: {},` in the initial state.

**Shared behavior.** In `src/services/boardService.ts`, add `boardSorts` to the values imported from `../models/board-filters`. Import `priorities` from `../models/task` in the same import as `type Task`. Add `boardSort: 'DEFAULT'` to the `useUIStore.setState` call in `resetDemo`. Append these functions and the schema.

```ts
export const boardSortSchema = z.enum(boardSorts);

export function setBoardSort(input: unknown) {
  const boardSort = boardSortSchema.parse(input);
  useUIStore.setState({ boardSort });
  return boardSort;
}

export function sortBoardTasks(tasks: Task[], sort: z.infer<typeof boardSortSchema>): Task[] {
  if (sort === 'DEFAULT') return tasks;
  return [...tasks].sort((a, b) => {
    if (sort === 'PRIORITY') {
      return priorities.indexOf(b.priority) - priorities.indexOf(a.priority);
    }
    if (a.dueDate === null) return Number(b.dueDate !== null);
    if (b.dueDate === null) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
}
```

**Manual control.** In `src/pages/BoardPage.tsx`, add `Select` to the import for `MemberAvatar`. Add `setBoardSort` and `sortBoardTasks` to the existing board-service import. Replace `const matches = filterTasks(tasks, filters, today);` with the following.

```ts
const sort = useUIStore((state) => state.boardSort);
const matches = sortBoardTasks(filterTasks(tasks, filters, today), sort);
```

Insert this JSX at the beginning of `<div className="heading-actions">`.

```tsx
<Select label="Sort tasks" value={sort} onChange={(event) => setBoardSort(event.target.value)}>
  <option value="DEFAULT">Default order</option>
  <option value="PRIORITY">Priority</option>
  <option value="DUE_DATE">Due date</option>
</Select>
```

**Tool.** Add `sortBoard: 'sort_board',` immediately below `filterBoard` in `src/webmcp/toolNames.ts`. Create `src/webmcp/tools/board/sortBoard.tool.ts` with this code.

```ts
import { z } from 'zod';
import { boardSorts } from '../../../models/board-filters';
import { boardSortSchema, setBoardSort } from '../../../services/boardService';
import { notify } from '../../../store/uiStore';
import { defineTool, success, type Navigate } from '../../defineTool';
import { toolNames } from '../../toolNames';

export function sortBoardTool(navigate: Navigate) {
  return defineTool({
    name: toolNames.sortBoard,
    description: 'Reorder cards in the visible Kanban Board by priority or earliest due date.',
    inputSchema: {
      type: 'object',
      properties: { sort: { type: 'string', enum: boardSorts, description: 'Card order.' } },
      required: ['sort'],
      additionalProperties: false,
    },
    input: z.strictObject({ sort: boardSortSchema }),
    annotations: { readOnlyHint: false },
    run({ sort }) {
      const boardSort = setBoardSort(sort);
      navigate('/board');
      notify('Board order updated.');
      return success('Board order updated.', { sort: boardSort });
    },
  });
}
```

**Register and check.** Import `sortBoardTool` from `./tools/board/sortBoard.tool` in `src/webmcp/WebMCPProvider.tsx`. Add `useRegisteredTool(sortBoardTool(open), enabled),` immediately after the `filterBoardTool` registration. Reload the app. Use `{"sort":"PRIORITY"}` and check that the critical bug appears at the top of To Do. Set **Sort tasks** to **Due date** and verify that the order changes without changing which tasks match the active filters.
