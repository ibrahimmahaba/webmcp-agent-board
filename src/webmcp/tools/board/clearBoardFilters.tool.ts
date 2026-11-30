import { clearBoardFilters } from '../../../services/boardService';
import { notify } from '../../../store/uiStore';
import { defineTool, success, type Navigate } from '../../defineTool';
import { emptyInput, emptySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export function clearBoardFiltersTool(navigate: Navigate) {
  return defineTool({
    name: toolNames.clearBoardFilters,
    description: 'Clear active filters and show all tasks on the visible Kanban Board.',
    inputSchema: emptySchema,
    input: emptyInput,
    annotations: { readOnlyHint: false },
    run() {
      const summary = clearBoardFilters();
      navigate('/board');
      notify('Board filters cleared.');
      return success('Board filters cleared.', summary);
    },
  });
}
