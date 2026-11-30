import teamData from '../data/team-members.json';
import type { Task } from '../models/task';
import type { TeamMember } from '../models/team-member';

export const teamMembers: TeamMember[] = teamData;

export function getTeamWorkload(tasks: Task[]) {
  return teamMembers.map(({ id, name, role }) => {
    const assigned = tasks.filter((task) => task.assigneeId === id);
    const count = (status: Task['status']) =>
      assigned.filter((task) => task.status === status).length;
    const completedTasks = count('DONE');
    return {
      id,
      name,
      role,
      totalAssignedTasks: assigned.length,
      activeTasks: assigned.length - completedTasks,
      todoTasks: count('TODO'),
      inProgressTasks: count('IN_PROGRESS'),
      inReviewTasks: count('IN_REVIEW'),
      completedTasks,
    };
  });
}
