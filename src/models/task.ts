export const statuses = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
export const priorities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export const taskTypes = ['FEATURE', 'BUG', 'TASK', 'TESTING', 'DOCUMENTATION'] as const;

export type TaskStatus = (typeof statuses)[number];
export type TaskPriority = (typeof priorities)[number];
export type TaskType = (typeof taskTypes)[number];

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  type: TaskType;
  assigneeId: string | null;
  labels: string[];
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskDraft = Pick<Task, 'title'> & Partial<TaskFields>;
export type TaskFields = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>;

export const statusNames: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  IN_REVIEW: 'In Review',
  DONE: 'Done',
};
export const priorityNames: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};
export const typeNames: Record<TaskType, string> = {
  FEATURE: 'Feature',
  BUG: 'Bug',
  TASK: 'Task',
  TESTING: 'Testing',
  DOCUMENTATION: 'Docs',
};
