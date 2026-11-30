import { getTasks } from '../../../services/boardService';
import { defineTool, success } from '../../defineTool';
import { boardQueryInput, boardQuerySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export const getTasksTool = defineTool({
  name: toolNames.getTasks,
  description:
    'Retrieve tasks as structured data without changing the visible Kanban Board. Use for search, analysis, and discovering task IDs.',
  inputSchema: boardQuerySchema,
  input: boardQueryInput,
  annotations: { readOnlyHint: true, untrustedContentHint: true },
  run(input) {
    const tasks = getTasks(input);
    return success(`Found ${tasks.length} matching tasks.`, {
      tasks,
      matchingCount: tasks.length,
      matchingTaskIds: tasks.map(({ id }) => id),
    });
  },
});
