import {
  Activity,
  ChartNoAxesColumnIncreasing,
  CircleCheck,
  Clock,
  Layers,
  ListTodo,
} from 'lucide-react';
import { useLocalToday } from '../hooks/useLocalToday';
import { MemberAvatar } from '../components/common/Controls';
import { priorities, priorityNames, statuses, statusNames } from '../models/task';
import { getSprintSummary } from '../services/dashboardService';
import { getTeamWorkload } from '../services/teamService';
import { useTaskStore } from '../store/taskStore';

interface Bar {
  key: string;
  name: string;
  value: number;
  color: string;
}

function Distribution({ title, bars, total }: { title: string; bars: Bar[]; total: number }) {
  return (
    <section className="surface dashboard-panel">
      <h2>{title}</h2>
      <ul className="distribution">
        {bars.map(({ key, name, value, color }) => (
          <li key={key}>
            <div>
              <span>{name}</span>
              <strong>{value}</strong>
            </div>
            <div className="chart-track">
              <div style={{ width: `${total ? (value / total) * 100 : 0}%`, background: color }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const statusColors = ['#79859b', '#4662e9', '#a66fe0', '#269a77'];
const priorityColors = ['#6883b6', '#b18531', '#d67d2d', '#d34b62'];

export function DashboardPage() {
  const tasks = useTaskStore((state) => state.tasks);
  const today = useLocalToday();
  const summary = getSprintSummary(tasks, today);
  const workload = getTeamWorkload(tasks);
  const metrics = [
    { label: 'Total tasks', value: summary.totalTasks, Icon: Layers, color: 'blue' },
    { label: 'Completed', value: summary.completedTasks, Icon: CircleCheck, color: 'green' },
    { label: 'In progress', value: summary.inProgressTasks, Icon: Activity, color: 'purple' },
    { label: 'Overdue', value: summary.overdueTasks, Icon: Clock, color: 'rose' },
  ];

  return (
    <>
      <header className="page-heading">
        <div>
          <div className="page-kicker">
            <ChartNoAxesColumnIncreasing size={15} /> Project workspace
          </div>
          <h1>Dashboard</h1>
          <p>Track sprint progress and team workload.</p>
        </div>
      </header>
      <div className="metrics-grid">
        {metrics.map(({ label, value, Icon, color }) => (
          <div className="surface metric-card" key={label}>
            <span className={`metric-icon metric-${color}`}>
              <Icon size={20} />
            </span>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <section className="surface completion-panel">
        <ListTodo size={23} />
        <div>
          <h2>Sprint completion</h2>
          <p>
            {summary.completedTasks} of {summary.totalTasks} tasks complete
          </p>
        </div>
        <progress aria-label="Sprint completion" max={100} value={summary.completionPercentage} />
        <strong>{summary.completionPercentage}%</strong>
      </section>
      <div className="dashboard-grid">
        <Distribution
          title="Tasks by status"
          total={summary.totalTasks}
          bars={statuses.map((key, index) => ({
            key,
            name: statusNames[key],
            value: summary.byStatus[key],
            color: statusColors[index],
          }))}
        />
        <Distribution
          title="Tasks by priority"
          total={summary.totalTasks}
          bars={priorities.map((key, index) => ({
            key,
            name: priorityNames[key],
            value: summary.byPriority[key],
            color: priorityColors[index],
          }))}
        />
      </div>
      <section className="surface dashboard-panel workload-panel">
        <h2>Team workload</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Team member</th>
                <th scope="col">Assigned</th>
                <th scope="col">Active</th>
                <th scope="col">To Do</th>
                <th scope="col">In Progress</th>
                <th scope="col">In Review</th>
                <th scope="col">Done</th>
              </tr>
            </thead>
            <tbody>
              {workload.map((member) => (
                <tr key={member.id}>
                  <th scope="row">
                    <span className="workload-member">
                      <MemberAvatar id={member.id} />
                      <span>
                        {member.name}
                        <small>{member.role}</small>
                      </span>
                    </span>
                  </th>
                  <td>{member.totalAssignedTasks}</td>
                  <td>{member.activeTasks}</td>
                  <td>{member.todoTasks}</td>
                  <td>{member.inProgressTasks}</td>
                  <td>{member.inReviewTasks}</td>
                  <td>{member.completedTasks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
