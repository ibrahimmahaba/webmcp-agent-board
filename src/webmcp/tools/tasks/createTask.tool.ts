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
