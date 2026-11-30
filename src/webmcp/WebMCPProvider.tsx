import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useWebMCP, type WebMCPState } from 'use-webmcp-tool';
import { useUIStore } from '../store/uiStore';
import type { ToolOptions } from './defineTool';
import { clearBoardFiltersTool } from './tools/board/clearBoardFilters.tool';
import { filterBoardTool } from './tools/board/filterBoard.tool';
import { getSprintSummaryTool } from './tools/dashboard/getSprintSummary.tool';
import { navigateToPageTool } from './tools/navigation/navigateToPage.tool';
import { assignTaskTool } from './tools/tasks/assignTask.tool';
import { createTaskTool } from './tools/tasks/createTask.tool';
import { getTaskDetailsTool } from './tools/tasks/getTaskDetails.tool';
import { getTasksTool } from './tools/tasks/getTasks.tool';
import { updateTaskTool } from './tools/tasks/updateTask.tool';
import { updateTaskStatusTool } from './tools/tasks/updateTaskStatus.tool';
import { getTeamMembersTool } from './tools/team/getTeamMembers.tool';
import { getTeamWorkloadTool } from './tools/team/getTeamWorkload.tool';

type Registration = WebMCPState & { name: string };
const WebMCPContext = createContext<Registration[]>([]);

function useRegisteredTool(tool: ToolOptions, enabled: boolean): Registration {
  const registration = useWebMCP({ ...tool, enabled });
  return { name: tool.name, ...registration };
}

export function WebMCPProvider({ children }: { children: ReactNode }) {
  const enabled = useUIStore((state) => state.integrationEnabled);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const currentPath = useRef(pathname);
  useLayoutEffect(() => {
    currentPath.current = pathname;
  }, [pathname]);
  const open = (path: string) => {
    if (path === currentPath.current) return;
    currentPath.current = path;
    void navigate(path);
  };

  // This provider stays mounted across routes. The hook aborts each registration on cleanup.
  const registrations = [
    useRegisteredTool(getTasksTool, enabled),
    useRegisteredTool(filterBoardTool(open), enabled),
    useRegisteredTool(clearBoardFiltersTool(open), enabled),
    useRegisteredTool(getTaskDetailsTool, enabled),
    useRegisteredTool(createTaskTool, enabled),
    useRegisteredTool(updateTaskTool, enabled),
    useRegisteredTool(updateTaskStatusTool, enabled),
    useRegisteredTool(assignTaskTool, enabled),
    useRegisteredTool(getTeamMembersTool, enabled),
    useRegisteredTool(getTeamWorkloadTool, enabled),
    useRegisteredTool(getSprintSummaryTool, enabled),
    useRegisteredTool(navigateToPageTool(open), enabled),
  ];

  return <WebMCPContext.Provider value={registrations}>{children}</WebMCPContext.Provider>;
}

export function useWebMCPStatus() {
  const registrations = useContext(WebMCPContext);
  const enabled = useUIStore((state) => state.integrationEnabled);
  const supported = registrations.some((entry) => entry.supported);
  const registered = registrations.filter((entry) => entry.registered).length;
  return { enabled, supported, registered, registrations };
}
