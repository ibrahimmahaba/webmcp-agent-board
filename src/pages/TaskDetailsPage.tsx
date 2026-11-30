import { Button } from '@mui/material';
import { ClipboardList, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { TaskForm } from '../components/tasks/TaskForm';
import { deleteTask, updateTask } from '../services/taskService';
import { useTaskStore } from '../store/taskStore';
import { notify } from '../store/uiStore';

const formatTimestamp = (timestamp: string) =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(timestamp),
  );

export function TaskDetailsPage() {
  const { taskId } = useParams();
  const task = useTaskStore((state) => state.tasks.find((item) => item.id === taskId));
  const navigate = useNavigate();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  if (!task) {
    return (
      <header className="page-heading">
        <div>
          <h1>Task unavailable</h1>
          <p>We couldn’t find task {taskId}.</p>
          <Button component={Link} to="/board">
            Back to board
          </Button>
        </div>
      </header>
    );
  }

  return (
    <>
      <div className="breadcrumbs">
        <Link to="/board">Kanban board</Link>
        <span>/</span>
        <span>{task.id}</span>
      </div>
      <header className="page-heading detail-heading">
        <div>
          <div className="page-kicker">
            <ClipboardList size={15} /> {task.id}
          </div>
          <h1>{task.title}</h1>
        </div>
        <Button
          color="error"
          variant="outlined"
          startIcon={<Trash2 size={16} />}
          onClick={() => setPendingDeleteId(task.id)}
        >
          Delete task
        </Button>
      </header>
      <div className="detail-grid">
        <section className="surface details-form" aria-labelledby="task-fields">
          <h2 id="task-fields">Task details</h2>
          <TaskForm
            key={task.id}
            mode="edit"
            baseline={task}
            onSave={(fields) => {
              updateTask(task.id, fields);
              notify(`Updated ${task.id}.`);
            }}
          />
        </section>
        <aside className="surface task-metadata">
          <h2>Activity</h2>
          <dl>
            <dt>Created</dt>
            <dd>
              <time dateTime={task.createdAt}>{formatTimestamp(task.createdAt)}</time>
            </dd>
            <dt>Last updated</dt>
            <dd>
              <time dateTime={task.updatedAt}>{formatTimestamp(task.updatedAt)}</time>
            </dd>
          </dl>
        </aside>
      </div>
      {pendingDeleteId === task.id && (
        <ConfirmDialog
          title={`Delete ${task.id}?`}
          message={`“${task.title}” will be permanently removed.`}
          action="Delete task"
          onClose={() => setPendingDeleteId(null)}
          onConfirm={() => {
            deleteTask(task.id);
            setPendingDeleteId(null);
            notify(`Deleted ${task.id}.`);
            void navigate('/board');
          }}
        />
      )}
    </>
  );
}
