import { z } from 'zod';
import { UNASSIGNED, type BoardFilters } from '../models/board-filters';
import type { Task } from '../models/task';
import { resetTasks, useTaskStore } from '../store/taskStore';
import { useUIStore } from '../store/uiStore';
import { isOverdue, localDate } from '../utils/dates';
import {
  assigneeSchema,
  labelSchema,
  prioritySchema,
  statusSchema,
  typeSchema,
} from './validation';

export const boardFiltersSchema = z.strictObject({
  search: z.string().max(200).optional(),
  priority: prioritySchema.optional(),
  status: statusSchema.optional(),
  assigneeId: assigneeSchema.optional(),
  type: typeSchema.optional(),
  label: labelSchema
    .refine(
      (label) => getBoardLabels().includes(label),
      'Choose a label currently used on the board.',
    )
    .optional(),
  overdueOnly: z.boolean().optional(),
});

export function getBoardLabels(tasks = useTaskStore.getState().tasks): string[] {
  return [...new Set(tasks.flatMap((task) => task.labels))].sort((a, b) => a.localeCompare(b));
}

export function parseBoardFilters(input: unknown): BoardFilters {
  const filters = boardFiltersSchema.parse(input);
  return Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== '' && value !== false,
    ),
  );
}

export function filterTasks(tasks: Task[], filters: BoardFilters, today = localDate()): Task[] {
  const search = filters.search?.trim().toLowerCase();
  const assignee = filters.assigneeId === UNASSIGNED ? null : filters.assigneeId;
  return tasks.filter(
    (task) =>
      (!search ||
        [task.id, task.title, task.description].some((text) =>
          text.toLowerCase().includes(search),
        )) &&
      (!filters.priority || task.priority === filters.priority) &&
      (!filters.status || task.status === filters.status) &&
      (assignee === undefined || task.assigneeId === assignee) &&
      (!filters.type || task.type === filters.type) &&
      (!filters.label || task.labels.includes(filters.label)) &&
      (!filters.overdueOnly || isOverdue(task, today)),
  );
}

export function getTasks(input: unknown = {}) {
  return filterTasks(useTaskStore.getState().tasks, parseBoardFilters(input));
}

export function replaceBoardFilters(input: unknown) {
  const appliedFilters = parseBoardFilters(input);
  const matches = filterTasks(useTaskStore.getState().tasks, appliedFilters);
  useUIStore.setState({ filters: appliedFilters });
  return {
    appliedFilters,
    matchingCount: matches.length,
    matchingTaskIds: matches.map(({ id }) => id),
  };
}

export function changeBoardFilter<K extends keyof BoardFilters>(key: K, value: BoardFilters[K]) {
  const { filters } = useUIStore.getState();
  // A task edit can remove the board's last use of a label while that filter is active.
  const label =
    filters.label && getBoardLabels().includes(filters.label) ? filters.label : undefined;
  return replaceBoardFilters({ ...filters, label, [key]: value });
}

export function clearBoardFilters() {
  return replaceBoardFilters({});
}

export function resetDemo() {
  resetTasks();
  useUIStore.setState({ filters: {}, executions: [], highlightedTask: null });
}
