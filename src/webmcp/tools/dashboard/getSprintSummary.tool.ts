import { getSprintSummary } from '../../../services/dashboardService';
import { useTaskStore } from '../../../store/taskStore';
import { defineTool, success } from '../../defineTool';
import { emptyInput, emptySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export const getSprintSummaryTool = defineTool({
  name: toolNames.getSprintSummary,
  description:
    'Read sprint totals, completion percentage, overdue count, and distributions by priority and status without changing the page.',
  inputSchema: emptySchema,
  input: emptyInput,
  annotations: { readOnlyHint: true },
  run() {
    return success(
      'Calculated sprint statistics.',
      getSprintSummary(useTaskStore.getState().tasks),
    );
  },
});
