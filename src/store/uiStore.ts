import { create } from 'zustand';
import type { BoardFilters } from '../models/board-filters';

export interface ToolExecution {
  id: number;
  timestamp: string;
  toolName: string;
  input: unknown;
  durationMs: number;
  result: { success: boolean; message: string; data?: unknown; code?: string };
}

interface UIState {
  filters: BoardFilters;
  integrationEnabled: boolean;
  executions: ToolExecution[];
  notice: { id: number; message: string; severity: 'success' | 'error' } | null;
  highlightedTask: { id: string; version: number } | null;
}

export const useUIStore = create<UIState>(() => ({
  filters: {},
  integrationEnabled: true,
  executions: [],
  notice: null,
  highlightedTask: null,
}));

let eventId = 0;

export function notify(message: string, severity: 'success' | 'error' = 'success') {
  useUIStore.setState({ notice: { id: ++eventId, message, severity } });
}

export function highlightTask(id: string) {
  useUIStore.setState({ highlightedTask: { id, version: ++eventId } });
}

export function addExecution(entry: Omit<ToolExecution, 'id'>) {
  useUIStore.setState(({ executions }) => ({
    executions: [{ id: ++eventId, ...entry }, ...executions].slice(0, 100),
  }));
}
