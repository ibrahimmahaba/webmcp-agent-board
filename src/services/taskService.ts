import type { Task } from '../models/task';
import { useTaskStore } from '../store/taskStore';
import { ApplicationError } from '../utils/errors';
import { taskDraftSchema, taskIdSchema, taskPatchSchema } from './validation';

export function getTask(taskId: string): Task {
  const id = taskIdSchema.parse(taskId);
  const task = useTaskStore.getState().tasks.find((item) => item.id === id);
  if (!task) throw new ApplicationError('TASK_NOT_FOUND', `Task ${id} was not found.`);
  return task;
}

export function createTask(input: unknown): Task {
  const draft = taskDraftSchema.parse(input);
  const { nextTaskNumber, tasks } = useTaskStore.getState();
  if (nextTaskNumber >= Number.MAX_SAFE_INTEGER) {
    throw new ApplicationError('TASK_LIMIT', 'The board has reached its task ID limit.');
  }
  const timestamp = new Date().toISOString();
  const task: Task = {
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    type: 'TASK',
    assigneeId: null,
    labels: [],
    dueDate: null,
    ...Object.fromEntries(Object.entries(draft).filter(([, value]) => value !== undefined)),
    title: draft.title,
    id: `DEV-${String(nextTaskNumber).padStart(3, '0')}`,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  useTaskStore.setState({ tasks: [...tasks, task], nextTaskNumber: nextTaskNumber + 1 });
  return task;
}

export function updateTask(taskId: string, input: unknown): Task {
  const previous = getTask(taskId);
  const patch = taskPatchSchema.parse(input);
  const supplied = Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== undefined),
  );
  const updatedAt = new Date(
    Math.max(Date.now(), Date.parse(previous.updatedAt) + 1),
  ).toISOString();
  const task: Task = { ...previous, ...supplied, updatedAt };
  useTaskStore.setState(({ tasks }) => ({
    tasks: tasks.map((item) => (item.id === task.id ? task : item)),
  }));
  return task;
}

export function deleteTask(taskId: string) {
  const { id } = getTask(taskId);
  useTaskStore.setState(({ tasks }) => ({ tasks: tasks.filter((task) => task.id !== id) }));
}
