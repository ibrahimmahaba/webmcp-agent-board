import { CssBaseline, ThemeProvider } from '@mui/material';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '../components/layout/AppLayout';
import { BoardPage } from '../pages/BoardPage';
import { DashboardPage } from '../pages/DashboardPage';
import { TaskDetailsPage } from '../pages/TaskDetailsPage';
import { WebMCPProvider } from '../webmcp/WebMCPProvider';
import { theme } from './theme';

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <WebMCPProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/board" element={<BoardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/tasks/:taskId" element={<TaskDetailsPage />} />
            <Route path="*" element={<Navigate to="/board" replace />} />
          </Route>
        </Routes>
      </WebMCPProvider>
    </ThemeProvider>
  );
}
