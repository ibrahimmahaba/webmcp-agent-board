import { Alert, Button } from '@mui/material';
import { useState, type FormEvent } from 'react';
import {
  priorities,
  priorityNames,
  statuses,
  statusNames,
  taskTypes,
  typeNames,
  type TaskFields,
} from '../../models/task';
import { teamMembers } from '../../services/teamService';
import { errorMessage } from '../../utils/errors';
import { Select } from '../common/Controls';

const defaults: TaskFields = {
  title: '',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  type: 'TASK',
  assigneeId: null,
  dueDate: null,
  labels: [],
};

interface Props {
  baseline?: Partial<TaskFields>;
  mode: 'create' | 'edit';
  onSave: (fields: Partial<TaskFields>) => void;
  onCancel?: () => void;
}

export function TaskForm({ baseline, mode, onSave, onCancel }: Props) {
  const [changes, setChanges] = useState<Partial<TaskFields>>({});
  const [labelText, setLabelText] = useState<string | null>(null);
  const [error, setError] = useState('');
  const fields = { ...defaults, ...baseline, ...changes };
  const set = <K extends keyof TaskFields>(key: K, value: TaskFields[K]) =>
    setChanges((current) => ({ ...current, [key]: value }));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const labels = labelText
      ?.split(',')
      .map((label) => label.trim())
      .filter(Boolean);
    try {
      onSave({
        ...(mode === 'create' ? fields : changes),
        ...(labels ? { labels } : {}),
      });
      setChanges({});
      setLabelText(null);
      setError('');
    } catch (failure) {
      setError(errorMessage(failure));
    }
  }

  return (
    <form className="task-form" onSubmit={save}>
      {error && <Alert severity="error">{error}</Alert>}
      <label>
        Title
        <input
          required
          maxLength={120}
          value={fields.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Add checkout regression tests"
        />
      </label>
      <label>
        Description
        <textarea
          rows={4}
          maxLength={2000}
          value={fields.description}
          onChange={(e) => set('description', e.target.value)}
          placeholder="Describe the work…"
        />
      </label>
      <div className="form-grid">
        <Select
          label="Status"
          value={fields.status}
          onChange={(e) => set('status', e.target.value as TaskFields['status'])}
        >
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusNames[status]}
            </option>
          ))}
        </Select>
        <Select
          label="Priority"
          value={fields.priority}
          onChange={(e) => set('priority', e.target.value as TaskFields['priority'])}
        >
          {priorities.map((priority) => (
            <option key={priority} value={priority}>
              {priorityNames[priority]}
            </option>
          ))}
        </Select>
        <Select
          label="Type"
          value={fields.type}
          onChange={(e) => set('type', e.target.value as TaskFields['type'])}
        >
          {taskTypes.map((type) => (
            <option key={type} value={type}>
              {typeNames[type]}
            </option>
          ))}
        </Select>
        <Select
          label="Assignee"
          value={fields.assigneeId ?? ''}
          onChange={(e) => set('assigneeId', e.target.value || null)}
        >
          <option value="">Unassigned</option>
          {teamMembers.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <label>
          Due date
          <input
            type="date"
            value={fields.dueDate ?? ''}
            onChange={(e) => set('dueDate', e.target.value || null)}
          />
        </label>
        <label>
          <span>
            Labels <span className="field-hint">(comma-separated)</span>
          </span>
          <input
            value={labelText ?? fields.labels.join(', ')}
            onChange={(e) => setLabelText(e.target.value)}
            placeholder="frontend, qa"
          />
        </label>
      </div>
      <div className="form-actions">
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button
          type="submit"
          variant="contained"
          disabled={mode === 'edit' && !Object.keys(changes).length && labelText === null}
        >
          {mode === 'create' ? 'Create task' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
