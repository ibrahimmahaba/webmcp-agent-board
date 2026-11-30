import type { Task } from '../models/task';

const friendlyDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

export function localDate(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function offsetDate(days: number, from = new Date()): string {
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return localDate(date);
}

export function isOverdue(task: Task, today = localDate()): boolean {
  return task.status !== 'DONE' && task.dueDate !== null && task.dueDate < today;
}

export function formatDueDate(date: string): string {
  return friendlyDate.format(new Date(`${date}T00:00:00`));
}
