import { z } from 'zod';
import { getTask } from '../../../services/taskService';
import { taskIdSchema } from '../../../services/validation';
import { defineTool, success } from '../../defineTool';
import { taskIdProperty } from '../../schemas';
import { toolNames } from '../../toolNames';

export const getTaskDetailsTool = defineTool({
  name: toolNames.getTaskDetails,
  description: 'Read the complete record for a known task ID without opening its details page.',
  inputSchema: {
    type: 'object',
    properties: { taskId: taskIdProperty },
    required: ['taskId'],
    additionalProperties: false,
  },
  input: z.strictObject({ taskId: taskIdSchema }),
  annotations: { readOnlyHint: true, untrustedContentHint: true },
  run({ taskId }) {
    return success(`Retrieved ${taskId}.`, { task: getTask(taskId) });
  },
});
