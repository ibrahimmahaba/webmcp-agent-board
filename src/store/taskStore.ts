import { create } from 'zustand';
import { z } from 'zod';
import taskData from '../data/tasks.json';
import type { Task } from '../models/task';
import { storedTaskSchema } from '../services/validation';
import { offsetDate } from '../utils/dates';

export const TASK_STORAGE_KEY = 'agentboard.tasks.v1';

interface TaskState {
  tasks: Task[];
  nextTaskNumber: number;
}

function seedTasks(): TaskState {
  const now = new Date();
  const timestamp = now.toISOString();
  const tasks = taskData.map(({ dueInDays, ...task }) =>
    storedTaskSchema.parse({
      ...task,
      dueDate: dueInDays === null ? null : offsetDate(dueInDays, now),
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
  );
  return { tasks, nextTaskNumber: tasks.length + 1 };
}

const savedState = z.strictObject({
  tasks: z.array(storedTaskSchema),
  nextTaskNumber: z.number().int().positive(),
});

function loadTasks(): TaskState {
  try {
    const snapshot = savedState.parse(JSON.parse(localStorage.getItem(TASK_STORAGE_KEY) ?? 'null'));
    if (new Set(snapshot.tasks.map(({ id }) => id)).size !== snapshot.tasks.length)
      return seedTasks();
    const highestId = snapshot.tasks.reduce(
      (max, task) => Math.max(max, Number(task.id.slice(4))),
      0,
    );
    if (!Number.isSafeInteger(highestId)) return seedTasks();
    return { ...snapshot, nextTaskNumber: Math.max(snapshot.nextTaskNumber, highestId + 1) };
  } catch {
    return seedTasks();
  }
}

export function createTaskStore() {
  const store = create<TaskState>(() => loadTasks());
  const save = (state: TaskState) => {
    try {
      localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // A blocked or full LocalStorage must not prevent editing the current board.
    }
  };
  save(store.getState());
  store.subscribe(save);
  return store;
}

export const useTaskStore = createTaskStore();
export function resetTasks() {
  useTaskStore.setState(seedTasks());
}
