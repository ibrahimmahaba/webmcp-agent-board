import { Button, Dialog, DialogContent, DialogTitle } from '@mui/material';
import { Columns3, Plus, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { BoardFilters } from '../components/board/BoardFilters';
import { KanbanBoard } from '../components/board/KanbanBoard';
import { MemberAvatar } from '../components/common/Controls';
import { TaskForm } from '../components/tasks/TaskForm';
import { useLocalToday } from '../hooks/useLocalToday';
import type { TaskStatus } from '../models/task';
import { clearBoardFilters, filterTasks, getBoardLabels } from '../services/boardService';
import { createTask } from '../services/taskService';
import { teamMembers } from '../services/teamService';
import { useTaskStore } from '../store/taskStore';
import { notify, useUIStore } from '../store/uiStore';

export function BoardPage() {
  const tasks = useTaskStore((state) => state.tasks);
  const filters = useUIStore((state) => state.filters);
  const labels = useMemo(() => getBoardLabels(tasks), [tasks]);
  const today = useLocalToday();
  const matches = filterTasks(tasks, filters, today);
  const [createStatus, setCreateStatus] = useState<TaskStatus | null>(null);
  const filtered = Object.keys(filters).length > 0;

  return (
    <>
      <header className="page-heading">
        <div>
          <div className="page-kicker">
            <Columns3 size={15} /> Project workspace
          </div>
          <h1>Kanban board</h1>
          <p>One workspace. Humans and AI agents working together.</p>
        </div>
        <div className="heading-actions">
          <div className="avatar-stack" aria-label="Project team">
            {teamMembers.map(({ id }) => (
              <MemberAvatar key={id} id={id} />
            ))}
          </div>
          <Button
            variant="contained"
            startIcon={<Plus size={18} />}
            onClick={() => setCreateStatus('TODO')}
          >
            New task
          </Button>
        </div>
      </header>
      <BoardFilters
        filters={filters}
        labels={labels}
        matchingCount={matches.length}
        totalCount={tasks.length}
      />
      {!matches.length && (
        <div className="board-empty">
          <SearchX size={23} />
          <div>
            <strong>{filtered ? 'No matching tasks' : 'Your board is empty'}</strong>
            <p>
              {filtered
                ? 'Clear filters to see the full board.'
                : 'Create a task to start tracking work.'}
            </p>
          </div>
          <Button onClick={filtered ? clearBoardFilters : () => setCreateStatus('TODO')}>
            {filtered ? 'Clear filters' : 'New task'}
          </Button>
        </div>
      )}
      <KanbanBoard tasks={matches} today={today} onAdd={setCreateStatus} />
      {createStatus && (
        <Dialog open onClose={() => setCreateStatus(null)} aria-labelledby="new-task-title">
          <DialogTitle id="new-task-title">New task</DialogTitle>
          <DialogContent>
            <TaskForm
              mode="create"
              baseline={{ status: createStatus }}
              onCancel={() => setCreateStatus(null)}
              onSave={(fields) => {
                const task = createTask(fields);
                const visible = filterTasks([task], useUIStore.getState().filters).length > 0;
                notify(
                  visible
                    ? `Created ${task.id}.`
                    : `Created ${task.id}. Current filters hide this task.`,
                );
                setCreateStatus(null);
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
