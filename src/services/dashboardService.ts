import { priorities, statuses, type Task } from '../models/task';
import { isOverdue, localDate } from '../utils/dates';

export function getSprintSummary(tasks: Task[], today = localDate()) {
  const byStatus = Object.fromEntries(
    statuses.map((status) => [status, tasks.filter((task) => task.status === status).length]),
  ) as Record<Task['status'], number>;
  const byPriority = Object.fromEntries(
    priorities.map((priority) => [
      priority,
      tasks.filter((task) => task.priority === priority).length,
    ]),
  ) as Record<Task['priority'], number>;
  return {
    totalTasks: tasks.length,
    completedTasks: byStatus.DONE,
    activeTasks: tasks.length - byStatus.DONE,
    inProgressTasks: byStatus.IN_PROGRESS,
    overdueTasks: tasks.filter((task) => isOverdue(task, today)).length,
    completionPercentage: tasks.length ? Math.round((byStatus.DONE / tasks.length) * 100) : 0,
    byStatus,
    byPriority,
  };
}
