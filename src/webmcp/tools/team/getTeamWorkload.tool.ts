import { getTeamWorkload } from '../../../services/teamService';
import { useTaskStore } from '../../../store/taskStore';
import { defineTool, success } from '../../defineTool';
import { emptyInput, emptySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export const getTeamWorkloadTool = defineTool({
  name: toolNames.getTeamWorkload,
  description:
    'Get each team member’s assigned, active, and completed task counts plus counts by status. Active includes all statuses except Done.',
  inputSchema: emptySchema,
  input: emptyInput,
  annotations: { readOnlyHint: true },
  run() {
    return success('Calculated team workloads.', {
      workload: getTeamWorkload(useTaskStore.getState().tasks),
    });
  },
});
