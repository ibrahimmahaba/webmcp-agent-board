import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { IconButton } from '@mui/material';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { statuses, statusNames, type Task, type TaskStatus } from '../../models/task';
import { updateTask } from '../../services/taskService';
import { notify } from '../../store/uiStore';
import { errorMessage } from '../../utils/errors';
import { TaskCard, TaskCardContents } from './TaskCard';

const keyboardCoordinates: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return;
  const index = statuses.findIndex(
    (status) => status === (context.over?.id ?? context.active?.data.current?.status),
  );
  const direction = event.code === 'ArrowRight' ? 1 : -1;
  const target = context.droppableRects.get(statuses[index + direction]);
  if (target && context.collisionRect) {
    event.preventDefault();
    return {
      x:
        currentCoordinates.x +
        target.left +
        (target.width - context.collisionRect.width) / 2 -
        context.collisionRect.left,
      y: currentCoordinates.y,
    };
  }
};

interface Props {
  tasks: Task[];
  today: string;
  onAdd: (status: TaskStatus) => void;
}

function KanbanColumn({ status, tasks, today, onAdd }: Props & { status: TaskStatus }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      className={`kanban-column status-${status} ${isOver ? 'is-over' : ''}`}
      ref={setNodeRef}
      aria-label={statusNames[status]}
    >
      <header className="column-header">
        <div className="column-title">
          <span className="status-dot" />
          <h2>{statusNames[status]}</h2>
          <span className="column-count">{tasks.length}</span>
        </div>
        <IconButton
          size="small"
          onClick={() => onAdd(status)}
          aria-label={`Add task to ${statusNames[status]}`}
        >
          <Plus size={17} />
        </IconButton>
      </header>
      <div className="column-tasks">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} today={today} />
        ))}
        {!tasks.length && <div className="empty-column">No tasks in this column</div>}
      </div>
    </section>
  );
}

export function KanbanBoard({ tasks, today, onAdd }: Props) {
  const [dragId, setDragId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );
  const activeTask = tasks.find(({ id }) => id === dragId);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={(args) =>
        args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args)
      }
      onDragStart={({ active }) => setDragId(String(active.id))}
      onDragCancel={() => setDragId(null)}
      onDragEnd={({ active, over }) => {
        setDragId(null);
        const status = statuses.find((value) => value === over?.id);
        const task = tasks.find(({ id }) => id === active.id);
        if (!status || !task || task.status === status) return;
        try {
          updateTask(task.id, { status });
          notify(`Moved ${task.id} to ${statusNames[status]}.`);
        } catch (error) {
          notify(errorMessage(error), 'error');
        }
      }}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Press Space to pick up the task. Use Left and Right to choose a status, Space to drop, or Escape to cancel.',
        },
      }}
    >
      <div className="kanban-scroll">
        <div className="kanban-grid">
          {statuses.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              tasks={tasks.filter((task) => task.status === status)}
              today={today}
              onAdd={onAdd}
            />
          ))}
        </div>
      </div>
      <DragOverlay>
        {activeTask && (
          <div className="task-card drag-overlay" aria-hidden="true">
            <TaskCardContents task={activeTask} today={today} preview />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
