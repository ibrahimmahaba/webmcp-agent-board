import { z } from 'zod';
import { UNASSIGNED } from '../models/board-filters';
import { priorities, statuses, taskTypes, type TaskFields } from '../models/task';
import { boardFiltersSchema } from '../services/boardService';
import { assigneeSchema, editableFields } from '../services/validation';

export const emptyInput = z.strictObject({});
export const emptySchema = { type: 'object', properties: {}, additionalProperties: false };
export const taskIdProperty = { type: 'string', description: 'A task ID such as DEV-001.' };
export const statusProperty = { type: 'string', enum: statuses, description: 'Kanban column.' };
export const priorityProperty = { type: 'string', enum: priorities, description: 'Task priority.' };
const typeProperty = { type: 'string', enum: taskTypes, description: 'Type of work.' };
const assigneeIdProperty = {
  type: 'string',
  description: 'Team member ID from get_team_members, or UNASSIGNED.',
};

export const boardQuerySchema = {
  type: 'object',
  properties: {
    search: {
      type: 'string',
      description: 'Case-insensitive text in the task ID, title, or description.',
    },
    priority: priorityProperty,
    status: statusProperty,
    assigneeId: assigneeIdProperty,
    type: typeProperty,
    label: { type: 'string', description: 'Exact label used on the board.' },
    overdueOnly: { type: 'boolean', description: 'Limit to incomplete tasks due before today.' },
  },
  additionalProperties: false,
};

export const boardQueryInput = boardFiltersSchema;

export const assignInput = assigneeSchema.transform((id) => (id === UNASSIGNED ? null : id));
export const CLEAR_DUE_DATE = 'NONE';
const dueDateInput = z
  .union([z.iso.date(), z.literal(CLEAR_DUE_DATE)])
  .transform((date) => (date === CLEAR_DUE_DATE ? null : date));
export const taskInputFields = {
  ...editableFields,
  assigneeId: assignInput,
  dueDate: dueDateInput,
};
export const taskProperties = {
  title: { type: 'string', minLength: 1, maxLength: 120, description: 'Short task title.' },
  description: { type: 'string', maxLength: 2000, description: 'Description of the work.' },
  status: statusProperty,
  priority: priorityProperty,
  type: typeProperty,
  assigneeId: assigneeIdProperty,
  labels: {
    type: 'array',
    maxItems: 12,
    items: { type: 'string', maxLength: 32 },
    description: 'The complete list of labels. An empty list clears them.',
  },
  dueDate: {
    type: 'string',
    description: 'Local calendar date in YYYY-MM-DD format, or NONE to clear the due date.',
  },
} satisfies Record<keyof TaskFields, object>;
