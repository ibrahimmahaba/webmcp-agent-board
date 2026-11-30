import { z } from 'zod';
import { updateTask } from '../../../services/taskService';
import { taskIdSchema } from '../../../services/validation';
import { highlightTask, notify } from '../../../store/uiStore';
import { defineTool, success } from '../../defineTool';
import { taskIdProperty, taskInputFields, taskProperties } from '../../schemas';
import { toolNames } from '../../toolNames';

export const updateTaskTool = defineTool({
  name: toolNames.updateTask,
  description:
    'Update one or more fields on a known task. Supply only fields to change. Use UNASSIGNED to remove an assignee and NONE to clear a due date.',
  inputSchema: {
    type: 'object',
    properties: { taskId: taskIdProperty, ...taskProperties },
    required: ['taskId'],
    additionalProperties: false,
  },
  input: z.strictObject(taskInputFields).partial().extend({ taskId: taskIdSchema }),
  annotations: { readOnlyHint: false, untrustedContentHint: true },
  run({ taskId, ...changes }) {
    const task = updateTask(taskId, changes);
    const message = `Updated ${task.id}.`;
    highlightTask(task.id);
    notify(message);
    return success(message, { taskId: task.id, task });
  },
});
