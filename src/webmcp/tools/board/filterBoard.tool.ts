import { replaceBoardFilters } from '../../../services/boardService';
import { notify } from '../../../store/uiStore';
import { defineTool, success, type Navigate } from '../../defineTool';
import { boardQueryInput, boardQuerySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export function filterBoardTool(navigate: Navigate) {
  return defineTool({
    name: toolNames.filterBoard,
    description:
      'Apply filters to the visible Kanban Board. Use when the user wants to see matching cards on the website. Replaces all existing filters. Send {} to clear them.',
    inputSchema: boardQuerySchema,
    input: boardQueryInput,
    annotations: { readOnlyHint: false, untrustedContentHint: true },
    run(input) {
      const summary = replaceBoardFilters(input);
      navigate('/board');
      const message = `Board filters applied. ${summary.matchingCount} matching tasks.`;
      notify(message);
      return success(message, summary);
    },
  });
}
