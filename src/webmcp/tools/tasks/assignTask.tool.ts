import { z } from 'zod';
import { updateTask } from '../../../services/taskService';
import { teamMembers } from '../../../services/teamService';
import { taskIdSchema } from '../../../services/validation';
import { highlightTask, notify } from '../../../store/uiStore';
import { defineTool, success } from '../../defineTool';
import { assignInput, taskIdProperty, taskProperties } from '../../schemas';
import { toolNames } from '../../toolNames';

export const assignTaskTool = defineTool({
  name: toolNames.assignTask,
  description:
    'Assign one task to a team member. Use get_team_members to resolve names to IDs, or use UNASSIGNED to remove the assignee.',
  inputSchema: {
    type: 'object',
    properties: { taskId: taskIdProperty, assigneeId: taskProperties.assigneeId },
    required: ['taskId', 'assigneeId'],
    additionalProperties: false,
  },
  input: z.strictObject({ taskId: taskIdSchema, assigneeId: assignInput }),
  annotations: { readOnlyHint: false },
  run({ taskId, assigneeId }) {
    const task = updateTask(taskId, { assigneeId });
    const assigneeName = teamMembers.find(({ id }) => id === assigneeId)?.name ?? null;
    const message = assigneeName
      ? `Assigned ${task.id} to ${assigneeName}.`
      : `Unassigned ${task.id}.`;
    highlightTask(task.id);
    notify(message);
    return success(message, { taskId: task.id, assigneeId, assigneeName });
  },
});
