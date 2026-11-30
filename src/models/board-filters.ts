import type { TaskPriority, TaskStatus, TaskType } from './task';

export const UNASSIGNED = 'UNASSIGNED';

export interface BoardFilters {
  search?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
  assigneeId?: string;
  type?: TaskType;
  label?: string;
  overdueOnly?: boolean;
}
