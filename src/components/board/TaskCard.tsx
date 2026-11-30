import { IconButton, Menu, MenuItem } from '@mui/material';
import { useDraggable } from '@dnd-kit/core';
import {
  ArrowDown,
  ArrowUp,
  Bug,
  CalendarDays,
  ClipboardList,
  FileText,
  FlaskConical,
  GripVertical,
  MoreHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  priorities,
  priorityNames,
  typeNames,
  type Task,
  type TaskPriority,
} from '../../models/task';
import { teamMembers } from '../../services/teamService';
import { deleteTask, updateTask } from '../../services/taskService';
import { notify, useUIStore } from '../../store/uiStore';
import { formatDueDate, isOverdue } from '../../utils/dates';
import { errorMessage } from '../../utils/errors';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MemberAvatar, Select } from '../common/Controls';

const typeIcons = {
  FEATURE: Sparkles,
  BUG: Bug,
  TASK: ClipboardList,
  TESTING: FlaskConical,
  DOCUMENTATION: FileText,
};
const priorityIcons = { LOW: ArrowDown, MEDIUM: null, HIGH: ArrowUp, CRITICAL: Zap };

export function TaskCardContents({
  task,
  today,
  preview,
}: {
  task: Task;
  today: string;
  preview?: boolean;
}) {
  const Icon = typeIcons[task.type];
  const PriorityIcon = priorityIcons[task.priority];
  const member = teamMembers.find(({ id }) => id === task.assigneeId);
  return (
    <>
      <div className="card-identifier">
        <Icon size={14} className={`type-icon type-${task.type}`} />
        {task.id}
        <span className="card-type">{typeNames[task.type]}</span>
      </div>
      {preview ? (
        <span className="task-title">{task.title}</span>
      ) : (
        <Link className="task-title" to={`/tasks/${task.id}`}>
          {task.title}
        </Link>
      )}
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-tags">
        <span className={`priority priority-${task.priority}`}>
          {PriorityIcon && <PriorityIcon size={12} />}
          {priorityNames[task.priority]}
        </span>
        {task.labels.map((label) => (
          <span key={label} className="task-label">
            {label}
          </span>
        ))}
      </div>
      <div className="task-footer">
        <span className="task-owner">
          <MemberAvatar id={task.assigneeId} />
          {member?.name ?? 'Unassigned'}
        </span>
        <span className={`task-due ${isOverdue(task, today) ? 'is-overdue' : ''}`}>
          <CalendarDays size={14} />
          {task.dueDate ? formatDueDate(task.dueDate) : 'No date'}
        </span>
      </div>
    </>
  );
}

export function TaskCard({ task, today }: { task: Task; today: string }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status },
  });
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [action, setAction] = useState<'priority' | 'assignee' | 'delete' | null>(null);
  const highlight = useUIStore((state) =>
    state.highlightedTask?.id === task.id ? state.highlightedTask.version : null,
  );

  function edit(patch: Partial<Task>) {
    try {
      updateTask(task.id, patch);
      notify(`Updated ${task.id}.`);
      setAction(null);
    } catch (error) {
      notify(errorMessage(error), 'error');
    }
  }

  return (
    <article
      ref={setNodeRef}
      className={`task-card ${isDragging ? 'is-dragging' : ''}`}
      aria-label={task.id}
    >
      {highlight && <span key={highlight} className="card-highlight" aria-hidden="true" />}
      <div className="card-actions">
        <IconButton
          onClick={(e) => setAnchor(e.currentTarget)}
          size="small"
          aria-label={`Actions for ${task.id}`}
          aria-haspopup="menu"
          aria-expanded={Boolean(anchor)}
        >
          <MoreHorizontal size={16} />
        </IconButton>
        <IconButton
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          size="small"
          className="drag-handle"
          aria-label={`Move ${task.id}`}
        >
          <GripVertical size={16} />
        </IconButton>
      </div>
      <TaskCardContents task={task} today={today} />
      {action === 'priority' && (
        <Select
          label={`Priority for ${task.id}`}
          autoFocus
          value={task.priority}
          onChange={(e) => edit({ priority: e.target.value as TaskPriority })}
        >
          {priorities.map((priority) => (
            <option key={priority} value={priority}>
              {priorityNames[priority]}
            </option>
          ))}
        </Select>
      )}
      {action === 'assignee' && (
        <Select
          label={`Assignee for ${task.id}`}
          autoFocus
          value={task.assigneeId ?? ''}
          onChange={(e) => edit({ assigneeId: e.target.value || null })}
        >
          <option value="">Unassigned</option>
          {teamMembers.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      )}
      {(action === 'priority' || action === 'assignee') && (
        <button
          className="quiet-button card-editor-close"
          type="button"
          onClick={() => setAction(null)}
        >
          Close
        </button>
      )}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <MenuItem component={Link} to={`/tasks/${task.id}`} onClick={() => setAnchor(null)}>
          Edit task
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setAction('priority');
          }}
        >
          Change priority
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setAction('assignee');
          }}
        >
          Change assignee
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            setAction('delete');
          }}
        >
          Delete task
        </MenuItem>
      </Menu>
      {action === 'delete' && (
        <ConfirmDialog
          title={`Delete ${task.id}?`}
          message={`“${task.title}” will be permanently removed.`}
          action="Delete task"
          onClose={() => setAction(null)}
          onConfirm={() => {
            deleteTask(task.id);
            setAction(null);
            notify(`Deleted ${task.id}.`);
          }}
        />
      )}
    </article>
  );
}
