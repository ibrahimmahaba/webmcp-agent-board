import { z } from 'zod';
import { statusNames } from '../../../models/task';
import { getTask, updateTask } from '../../../services/taskService';
import { statusSchema, taskIdSchema } from '../../../services/validation';
import { highlightTask, notify } from '../../../store/uiStore';
import { defineTool, success } from '../../defineTool';
import { statusProperty, taskIdProperty } from '../../schemas';
import { toolNames } from '../../toolNames';

export const updateTaskStatusTool = defineTool({
  name: toolNames.updateTaskStatus,
  description:
    'Move one task to a different Kanban column. For multiple tasks, retrieve their IDs and call once per task.',
  inputSchema: {
    type: 'object',
    properties: { taskId: taskIdProperty, status: statusProperty },
    required: ['taskId', 'status'],
    additionalProperties: false,
  },
  input: z.strictObject({ taskId: taskIdSchema, status: statusSchema }),
  annotations: { readOnlyHint: false },
  run({ taskId, status }) {
    const previousStatus = getTask(taskId).status;
    updateTask(taskId, { status });
    const message = `Moved ${taskId} to ${statusNames[status]}.`;
    highlightTask(taskId);
    notify(message);
    return success(message, { taskId, previousStatus, status });
  },
});
