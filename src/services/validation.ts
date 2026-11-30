import { z } from 'zod';
import { UNASSIGNED } from '../models/board-filters';
import { priorities, statuses, taskTypes } from '../models/task';
import { teamMembers } from './teamService';

export const prioritySchema = z.enum(priorities);
export const statusSchema = z.enum(statuses);
export const typeSchema = z.enum(taskTypes);
export const titleSchema = z.string().trim().min(1, 'Enter a task title.').max(120);
export const taskIdSchema = z
  .string()
  .trim()
  .regex(/^DEV-\d{3,}$/, 'Use a task ID such as DEV-001.');
export const assigneeSchema = z
  .string()
  .refine(
    (id) => id === UNASSIGNED || teamMembers.some((member) => member.id === id),
    'Choose a team member ID or UNASSIGNED.',
  );
const storedAssignee = assigneeSchema.refine((id) => id !== UNASSIGNED).nullable();
export const labelSchema = z.string().trim().min(1).max(32);
export const editableFields = {
  title: titleSchema,
  description: z.string().trim().max(2000),
  status: statusSchema,
  priority: prioritySchema,
  type: typeSchema,
  assigneeId: storedAssignee,
  labels: z
    .array(labelSchema)
    .max(12)
    .transform((labels) => [...new Set(labels)].sort()),
  dueDate: z.iso.date().nullable(),
};
export const taskFieldsSchema = z.strictObject(editableFields);
export const taskDraftSchema = taskFieldsSchema.partial().required({ title: true });
export const taskPatchSchema = taskFieldsSchema
  .partial()
  .refine(
    (patch) => Object.values(patch).some((value) => value !== undefined),
    'Supply at least one editable task field.',
  );
export const storedTaskSchema = taskFieldsSchema.extend({
  id: taskIdSchema,
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
