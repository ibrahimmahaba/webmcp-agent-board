import { z } from 'zod';
import { getTask } from '../../../services/taskService';
import { taskIdSchema } from '../../../services/validation';
import { ApplicationError } from '../../../utils/errors';
import { defineTool, success, type Navigate } from '../../defineTool';
import { taskIdProperty } from '../../schemas';
import { toolNames } from '../../toolNames';

const pages = ['BOARD', 'DASHBOARD', 'TASK_DETAILS'] as const;
export function navigateToPageTool(navigate: Navigate) {
  return defineTool({
    name: toolNames.navigateToPage,
    description:
      'Open the board, dashboard, or details for a known task ID. Use when the user wants to see a page.',
    inputSchema: {
      type: 'object',
      properties: {
        page: { type: 'string', enum: pages, description: 'AgentBoard page to open.' },
        taskId: taskIdProperty,
      },
      required: ['page'],
      additionalProperties: false,
    },
    input: z.strictObject({ page: z.enum(pages), taskId: taskIdSchema.optional() }),
    annotations: { readOnlyHint: false },
    run({ page, taskId }) {
      let path = page === 'BOARD' ? '/board' : '/dashboard';
      if (page === 'TASK_DETAILS') {
        if (!taskId)
          throw new ApplicationError('INVALID_INPUT', 'Supply taskId when opening TASK_DETAILS.');
        path = `/tasks/${getTask(taskId).id}`;
      }
      navigate(path);
      return success('Opened the requested page.', { page, path });
    },
  });
}
