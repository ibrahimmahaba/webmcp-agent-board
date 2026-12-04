# Live coding: build `create_task` on stage

The `workshop-start` branch is AgentBoard with `create_task` removed, leaving 11 tools. This guide rebuilds it in front of the audience. `main` keeps the finished version as a safety net.

```sh
git checkout workshop-start
npm install
npm run dev        # WebMCP panel shows 11 tools
```

## Anatomy of an AgentBoard tool

Every tool is one file with the same structure:

| Field         | Who reads it      | Purpose                                                        |
| ------------- | ----------------- | -------------------------------------------------------------- |
| `name`        | Agent             | Stable `snake_case` identifier, stored in `toolNames.ts`.      |
| `description` | Agent             | When and why to call the tool. This is the tool's contract.    |
| `inputSchema` | Agent             | JSON Schema for the arguments the model must produce.          |
| `input`       | Your code         | Zod validator that checks the real model-generated arguments.  |
| `annotations` | Agent and browser | Hints such as `readOnlyHint` and `untrustedContentHint`.       |
| `run(input)`  | Your code         | Calls the shared service, updates the UI, returns `success()`. |

## Option A: let an agent write it

Paste this prompt into Copilot, Gemini, or another coding agent with the repository open.

```text
In this AgentBoard repo, add a WebMCP tool named create_task.
- Add `createTask: 'create_task'` to src/webmcp/toolNames.ts after getTaskDetails.
- Create src/webmcp/tools/tasks/createTask.tool.ts using defineTool, following the
  pattern of updateTask.tool.ts. Reuse createTask() from services/taskService,
  taskProperties and taskInputFields from webmcp/schemas. Only title is required;
  reject unknown fields. Mark it readOnlyHint false, untrustedContentHint true.
- After creating, highlight the task, show a toast, and return taskId, task, and
  visibleOnBoard (whether the current board filters show it).
- Register it in src/webmcp/WebMCPProvider.tsx after getTaskDetailsTool.
- Update the expected tool count in src/tests/app.test.tsx from 11 to 12.
```

Review the diff with the audience and compare it to Option B.

## Option B: type or paste it in four steps

### 1. Name the tool in `src/webmcp/toolNames.ts`

```ts
  getTaskDetails: 'get_task_details',
  createTask: 'create_task',
```

### 2. Create `src/webmcp/tools/tasks/createTask.tool.ts`

```ts
import { z } from 'zod';
import { filterTasks } from '../../../services/boardService';
import { createTask } from '../../../services/taskService';
import { highlightTask, notify, useUIStore } from '../../../store/uiStore';
import { defineTool, success } from '../../defineTool';
import { taskInputFields, taskProperties } from '../../schemas';
import { toolNames } from '../../toolNames';

export const createTaskTool = defineTool({
  name: toolNames.createTask,
  description: 'Create a persistent task. Defaults to To Do, Medium, Task, and unassigned.',
  inputSchema: {
    type: 'object',
    properties: taskProperties,
    required: ['title'],
    additionalProperties: false,
  },
  input: z.strictObject(taskInputFields).partial().required({ title: true }),
  annotations: { readOnlyHint: false, untrustedContentHint: true },
  run(input) {
    const task = createTask(input);
    const visibleOnBoard = filterTasks([task], useUIStore.getState().filters).length > 0;
    const message = visibleOnBoard
      ? `Created ${task.id}.`
      : `Created ${task.id}. Current board filters hide this task.`;
    highlightTask(task.id);
    notify(message);
    return success(message, { taskId: task.id, task, visibleOnBoard });
  },
});
```

Talking points:

- The JSON Schema is what Gemini sees. The Zod validator is what protects the app.
- `createTask()` is the same service the **New task** button uses. Humans and agents share one code path.
- `visibleOnBoard` tells the agent when active filters hide the new card, so it can explain this to the user.

### 3. Register it in `src/webmcp/WebMCPProvider.tsx`

```ts
import { createTaskTool } from './tools/tasks/createTask.tool';
```

```ts
    useRegisteredTool(getTaskDetailsTool, enabled),
    useRegisteredTool(createTaskTool, enabled),
```

### 4. Update the tool count in `src/tests/app.test.tsx`

Change the expected count from `11` to `12` in the registration assertions and the `/WebMCP.*11 tools/` button name.

## Try it

1. Refresh Chrome. The WebMCP panel shows **12 tools**.
2. DevTools console:

   ```js
   const tools = await document.modelContext.getTools();
   const createTool = tools.find((t) => t.name === 'create_task');
   await document.modelContext.executeTool(createTool, {
     title: 'Hello from the console',
     priority: 'HIGH',
   });
   ```

3. Inspector with Gemini: “Create a high-priority feature called Implement Google SSO and assign it to Sarah.”
4. `npm run test` passes.

## Bonus: `get_overdue_tasks`

Follow [Add your first tool](WEBMCP_GUIDE.md#add-your-first-tool). It is a read-only tool with no arguments, which makes a good contrast with `create_task`.
