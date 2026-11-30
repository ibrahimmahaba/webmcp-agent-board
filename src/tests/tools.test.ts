import { describe, expect, it, vi } from 'vitest';
import { getTasks, replaceBoardFilters } from '../services/boardService';
import { getTask } from '../services/taskService';
import { useUIStore } from '../store/uiStore';
import type { ToolOptions } from '../webmcp/defineTool';
import { clearBoardFiltersTool } from '../webmcp/tools/board/clearBoardFilters.tool';
import { filterBoardTool } from '../webmcp/tools/board/filterBoard.tool';
import { getSprintSummaryTool } from '../webmcp/tools/dashboard/getSprintSummary.tool';
import { navigateToPageTool } from '../webmcp/tools/navigation/navigateToPage.tool';
import { assignTaskTool } from '../webmcp/tools/tasks/assignTask.tool';
import { createTaskTool } from '../webmcp/tools/tasks/createTask.tool';
import { getTaskDetailsTool } from '../webmcp/tools/tasks/getTaskDetails.tool';
import { getTasksTool } from '../webmcp/tools/tasks/getTasks.tool';
import { updateTaskTool } from '../webmcp/tools/tasks/updateTask.tool';
import { updateTaskStatusTool } from '../webmcp/tools/tasks/updateTaskStatus.tool';
import { getTeamMembersTool } from '../webmcp/tools/team/getTeamMembers.tool';
import { getTeamWorkloadTool } from '../webmcp/tools/team/getTeamWorkload.tool';

async function call(tool: ToolOptions, input: unknown = {}) {
  const result = await tool.execute(input, { signal: new AbortController().signal });
  return { error: result.isError, output: JSON.parse(result.content[0].text ?? '{}') as unknown };
}

describe('WebMCP tool adapters', () => {
  it('retrieves matches without changing visible filters', async () => {
    replaceBoardFilters({ status: 'DONE' });
    expect((await call(getTasksTool, { status: 'TODO', priority: 'HIGH' })).output).toMatchObject({
      data: { matchingCount: 3, matchingTaskIds: ['DEV-001', 'DEV-005', 'DEV-009'] },
    });
    expect(useUIStore.getState().filters).toEqual({ status: 'DONE' });
  });

  it('replaces existing filters and returns the same task IDs as the shared query', async () => {
    const navigate = vi.fn();
    replaceBoardFilters({ status: 'DONE' });
    const input = { status: 'TODO', priority: 'HIGH' };
    const result = await call(filterBoardTool(navigate), input);
    expect(result.output).toMatchObject({
      success: true,
      data: { appliedFilters: input, matchingTaskIds: getTasks(input).map(({ id }) => id) },
    });
    expect(useUIStore.getState().filters).toEqual(input);
    expect(navigate).toHaveBeenCalledWith('/board');
    expect((await call(clearBoardFiltersTool(navigate))).output).toMatchObject({
      data: { matchingCount: 24 },
    });
    expect(useUIStore.getState().filters).toEqual({});
  });

  it('creates a task hidden by existing filters, then updates and clears individual fields', async () => {
    replaceBoardFilters({ status: 'DONE' });
    const created = await call(createTaskTool, {
      title: 'A new bug',
      type: 'BUG',
      assigneeId: 'omar',
      dueDate: '2030-03-17',
    });
    expect(created.output).toMatchObject({ data: { taskId: 'DEV-025', visibleOnBoard: false } });
    expect(useUIStore.getState().filters).toEqual({ status: 'DONE' });
    const patched = await call(updateTaskTool, {
      taskId: 'DEV-025',
      assigneeId: 'UNASSIGNED',
      dueDate: 'NONE',
    });
    expect(patched.output).toMatchObject({
      data: { task: { title: 'A new bug', type: 'BUG', assigneeId: null, dueDate: null } },
    });
  });

  it('updates status and assignee through the same task service', async () => {
    expect(
      (await call(updateTaskStatusTool, { taskId: 'DEV-001', status: 'IN_REVIEW' })).output,
    ).toMatchObject({ data: { previousStatus: 'TODO', status: 'IN_REVIEW' } });
    expect(
      (await call(assignTaskTool, { taskId: 'DEV-001', assigneeId: 'peter' })).output,
    ).toMatchObject({ data: { assigneeId: 'peter' } });
    expect(getTask('DEV-001')).toMatchObject({ status: 'IN_REVIEW', assigneeId: 'peter' });
  });

  it('returns meaningful errors, rejects unknown fields, and logs failed calls', async () => {
    const invalid = await call(updateTaskStatusTool, { taskId: 'DEV-999', status: 'DONE' });
    expect(invalid).toMatchObject({
      error: true,
      output: { success: false, code: 'TASK_NOT_FOUND', message: 'Task DEV-999 was not found.' },
    });
    const payloads = [{ priority: 'URGENT' }, { extra: true }, [1], null];
    for (const input of payloads) {
      expect(await call(filterBoardTool(vi.fn()), input)).toMatchObject({
        error: true,
        output: { success: false, code: 'INVALID_INPUT' },
      });
    }
    expect(await call(updateTaskTool, { taskId: 'DEV-001' })).toMatchObject({
      error: true,
      output: { code: 'INVALID_INPUT', message: 'Supply at least one editable task field.' },
    });
    expect(useUIStore.getState().executions[0]).toMatchObject({
      toolName: 'update_task',
      result: { success: false },
    });
  });

  it('opens only supported pages and validates required task IDs', async () => {
    const navigate = vi.fn();
    const tool = navigateToPageTool(navigate);
    expect(await call(tool, { page: 'TASK_DETAILS' })).toMatchObject({
      error: true,
      output: { code: 'INVALID_INPUT' },
    });
    expect(await call(tool, { page: 'TASK_DETAILS', taskId: 'DEV-001' })).toMatchObject({
      output: { success: true, data: { path: '/tasks/DEV-001' } },
    });
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/tasks/DEV-001');
  });

  it('returns full task details, team data, workload, and sprint summary', async () => {
    expect((await call(getTaskDetailsTool, { taskId: 'DEV-001' })).output).toMatchObject({
      data: { task: getTask('DEV-001') },
    });
    expect((await call(getTeamMembersTool)).output).toMatchObject({
      data: {
        members: expect.arrayContaining([
          { id: 'peter', name: 'Peter', role: 'Software Engineer' },
        ]),
      },
    });
    expect((await call(getTeamWorkloadTool)).output).toMatchObject({
      data: {
        workload: expect.arrayContaining([
          expect.objectContaining({ id: 'peter', activeTasks: 1 }),
        ]),
      },
    });
    expect((await call(getSprintSummaryTool)).output).toMatchObject({
      data: { totalTasks: 24, completedTasks: 6 },
    });
  });

  it('bounds the execution history to the 100 most recent calls', async () => {
    for (let index = 0; index < 103; index++) await call(getTasksTool, { search: String(index) });
    const { executions } = useUIStore.getState();
    expect(executions).toHaveLength(100);
    expect(executions[0].input).toEqual({ search: '102' });
    expect(executions.at(-1)?.input).toEqual({ search: '3' });
  });
});
