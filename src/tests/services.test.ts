import { describe, expect, it } from 'vitest';
import { UNASSIGNED } from '../models/board-filters';
import {
  changeBoardFilter,
  clearBoardFilters,
  filterTasks,
  getTasks,
  replaceBoardFilters,
  resetDemo,
} from '../services/boardService';
import { getSprintSummary } from '../services/dashboardService';
import { createTask, deleteTask, getTask, updateTask } from '../services/taskService';
import { getTeamWorkload } from '../services/teamService';
import { createTaskStore, TASK_STORAGE_KEY, useTaskStore } from '../store/taskStore';
import { addExecution, useUIStore } from '../store/uiStore';
import { localDate, offsetDate } from '../utils/dates';

describe('task lifecycle', () => {
  it('creates a task with defaults and a stable unique ID', () => {
    const task = createTask({ title: '  Write a release note  ' });
    expect(task).toMatchObject({
      id: 'DEV-025',
      title: 'Write a release note',
      status: 'TODO',
      priority: 'MEDIUM',
      type: 'TASK',
      assigneeId: null,
      dueDate: null,
      labels: [],
    });
    deleteTask(task.id);
    expect(createTask({ title: 'Publish the release note' }).id).toBe('DEV-026');
  });

  it('updates status and assignment, preserving omitted fields and advancing the timestamp', () => {
    const before = getTask('DEV-001');
    const after = updateTask(before.id, { status: 'IN_PROGRESS', assigneeId: 'omar' });
    expect(after).toMatchObject({
      id: before.id,
      title: before.title,
      status: 'IN_PROGRESS',
      assigneeId: 'omar',
      createdAt: before.createdAt,
    });
    expect(Date.parse(after.updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt));
    expect(updateTask(before.id, { assigneeId: null }).assigneeId).toBeNull();
  });

  it('rejects missing and unknown fields, task IDs, team member IDs and invalid dates', () => {
    expect(() => createTask({ title: ' ' })).toThrow('Enter a task title');
    expect(() => createTask({ description: 'missing title' })).toThrow();
    expect(() => updateTask('DEV-999', { title: 'New title' })).toThrow('was not found');
    expect(() => updateTask('DEV-001', {})).toThrow('at least one editable');
    expect(() => updateTask('DEV-001', { assigneeId: 'unknown' })).toThrow('team member ID');
    expect(() => updateTask('DEV-001', { dueDate: '2026-02-29' })).toThrow();
    expect(() => updateTask('DEV-001', { status: 'OPEN' })).toThrow();
  });

  it('rehydrates saved changes and keeps the high-water mark after deletion', () => {
    const created = createTask({ title: 'Persist this task' });
    const removed = createTask({ title: 'Delete this task' });
    deleteTask(removed.id);
    expect(createTaskStore().getState()).toMatchObject({
      nextTaskNumber: 27,
      tasks: expect.arrayContaining([created]),
    });
  });

  it('recovers from malformed and incompatible storage and repairs a stale counter', () => {
    for (const invalid of [
      '{',
      '{"tasks":[]}',
      JSON.stringify({ tasks: [getTask('DEV-001'), getTask('DEV-001')], nextTaskNumber: 2 }),
    ]) {
      localStorage.setItem(TASK_STORAGE_KEY, invalid);
      expect(createTaskStore().getState().tasks).toHaveLength(24);
    }
    localStorage.setItem(
      TASK_STORAGE_KEY,
      JSON.stringify({ tasks: [getTask('DEV-024')], nextTaskNumber: 1 }),
    );
    expect(createTaskStore().getState().nextTaskNumber).toBe(25);
  });

  it('restores demo data, ID sequence, filters, and execution history', () => {
    createTask({ title: 'Temporary task' });
    replaceBoardFilters({ priority: 'HIGH' });
    addExecution({
      timestamp: new Date().toISOString(),
      toolName: 'example',
      input: {},
      durationMs: 1,
      result: { success: true, message: 'ok' },
    });
    resetDemo();
    expect(useTaskStore.getState().tasks).toHaveLength(24);
    expect(useTaskStore.getState().nextTaskNumber).toBe(25);
    expect(useUIStore.getState()).toMatchObject({ filters: {}, executions: [] });
    expect(createTaskStore().getState().tasks).toHaveLength(24);
  });
});

describe('board filtering', () => {
  const ids = (input: unknown) => getTasks(input).map(({ id }) => id);

  it('matches IDs, titles, and descriptions case-insensitively', () => {
    expect(ids({ search: 'dev-001' })).toEqual(['DEV-001']);
    expect(ids({ search: 'GOOGLE SSO' })).toEqual(['DEV-001']);
    expect(ids({ search: 'GATEWAY timeout' })).toEqual(['DEV-002']);
  });

  it('filters by priority, status, assignee, type, label, and unassigned', () => {
    expect(getTasks({ priority: 'HIGH' }).every((task) => task.priority === 'HIGH')).toBe(true);
    expect(ids({ status: 'DONE' })).toHaveLength(6);
    expect(ids({ assigneeId: 'peter' })).toEqual(['DEV-006', 'DEV-017']);
    expect(ids({ assigneeId: UNASSIGNED })).toEqual(['DEV-007', 'DEV-015']);
    expect(ids({ type: 'BUG', label: 'payments' })).toEqual(['DEV-002']);
  });

  it('combines filters with AND and applies manual edits to the same state', () => {
    expect(ids({ priority: 'HIGH', status: 'TODO' })).toEqual(['DEV-001', 'DEV-005', 'DEV-009']);
    expect(ids({ type: 'BUG', status: 'IN_PROGRESS', assigneeId: 'ahmed' })).toEqual([
      'DEV-002',
      'DEV-014',
    ]);
    replaceBoardFilters({ priority: 'HIGH' });
    expect(changeBoardFilter('status', 'TODO').matchingTaskIds).toEqual([
      'DEV-001',
      'DEV-005',
      'DEV-009',
    ]);
    expect(clearBoardFilters().matchingCount).toBe(24);
    expect(useUIStore.getState().filters).toEqual({});
  });

  it('uses today’s local date and excludes completed, undated, and due-today tasks', () => {
    const today = localDate();
    const base = getTask('DEV-001');
    const samples = [
      { ...base, id: 'DEV-001', dueDate: offsetDate(-1) },
      { ...base, id: 'DEV-002', dueDate: today },
      { ...base, id: 'DEV-003', dueDate: null },
      { ...getTask('DEV-006'), dueDate: offsetDate(-1) },
    ];
    expect(filterTasks(samples, { overdueOnly: true }, today).map(({ id }) => id)).toEqual([
      'DEV-001',
    ]);
    expect(ids({ overdueOnly: true })).toEqual(['DEV-002', 'DEV-005', 'DEV-007', 'DEV-021']);
  });

  it('rejects unknown filter values without changing visible filters or task records', () => {
    replaceBoardFilters({ status: 'TODO' });
    const { tasks } = useTaskStore.getState();
    expect(() => replaceBoardFilters({ label: 'missing' })).toThrow('label currently used');
    expect(() => replaceBoardFilters({ assigneeId: 'missing' })).toThrow('team member ID');
    expect(useUIStore.getState().filters).toEqual({ status: 'TODO' });
    expect(useTaskStore.getState().tasks).toBe(tasks);
  });
});

describe('analytics', () => {
  it('calculates team workload with a uniquely lowest active count', () => {
    const workload = getTeamWorkload(useTaskStore.getState().tasks);
    expect(workload.find(({ id }) => id === 'peter')).toMatchObject({
      activeTasks: 1,
      totalAssignedTasks: 2,
      inReviewTasks: 1,
      completedTasks: 1,
    });
    expect(workload.filter(({ activeTasks }) => activeTasks <= 1).map(({ id }) => id)).toEqual([
      'peter',
    ]);
    expect(workload.reduce((total, { totalAssignedTasks }) => total + totalAssignedTasks, 0)).toBe(
      22,
    );
  });

  it('calculates dashboard totals, distributions, and the empty-board percentage', () => {
    const summary = getSprintSummary(useTaskStore.getState().tasks);
    expect(summary).toMatchObject({
      totalTasks: 24,
      completedTasks: 6,
      inProgressTasks: 6,
      activeTasks: 18,
      overdueTasks: 4,
      completionPercentage: 25,
      byStatus: { TODO: 7, IN_PROGRESS: 6, IN_REVIEW: 5, DONE: 6 },
    });
    expect(Object.values(summary.byPriority).reduce((total, count) => total + count, 0)).toBe(24);
    expect(getSprintSummary([]).completionPercentage).toBe(0);
  });
});
