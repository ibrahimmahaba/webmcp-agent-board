import { Alert, Snackbar } from '@mui/material';
import { ChartNoAxesColumnIncreasing, Columns3, LayoutGrid, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { resetDemo } from '../../services/boardService';
import { notify, useUIStore } from '../../store/uiStore';
import { WebMCPStatus } from '../../webmcp/WebMCPStatus';
import { ConfirmDialog } from '../common/ConfirmDialog';

export function AppLayout() {
  const { pathname } = useLocation();
  const notice = useUIStore((state) => state.notice);
  const navigate = useNavigate();
  const [resetOpen, setResetOpen] = useState(false);
  const currentPage = pathname.startsWith('/tasks/')
    ? 'Task details'
    : pathname === '/dashboard'
      ? 'Dashboard'
      : 'Kanban board';
  const dismiss = () => {
    if (useUIStore.getState().notice?.id === notice?.id) useUIStore.setState({ notice: null });
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link className="brand" to="/board">
          <span className="brand-mark">
            <LayoutGrid size={21} strokeWidth={2.2} />
          </span>
          <span>
            Agent<span className="brand-accent">Board</span>
          </span>
        </Link>
        <div className="workspace">
          <div className="workspace-icon">D</div>
          <div>
            <strong>Development</strong>
            <small>Project workspace</small>
          </div>
        </div>
        <nav className="workspace-nav" aria-label="Workspace">
          <NavLink
            to="/board"
            className={({ isActive }) =>
              isActive || pathname.startsWith('/tasks/') ? 'nav-active' : ''
            }
          >
            <Columns3 size={18} /> Board
          </NavLink>
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'nav-active' : '')}>
            <ChartNoAxesColumnIncreasing size={18} /> Dashboard
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <button className="reset-button" onClick={() => setResetOpen(true)}>
            <RotateCcw size={16} /> Reset demo data
          </button>
        </div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <div className="topbar-path">
            <span>Workspace</span>
            <span>/</span>
            <strong>{currentPage}</strong>
          </div>
          <WebMCPStatus />
        </header>
        <main id="main" className="main-content">
          <Outlet />
        </main>
      </div>
      {!!notice && (
        <Snackbar
          key={notice.id}
          open
          autoHideDuration={4200}
          onClose={(_, reason) => {
            if (reason !== 'clickaway') dismiss();
          }}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert severity={notice.severity} onClose={dismiss} variant="filled">
            {notice.message}
          </Alert>
        </Snackbar>
      )}
      {resetOpen && (
        <ConfirmDialog
          title="Reset demo data?"
          message="This restores the original tasks and clears board filters and tool history. Your changes to tasks will be lost."
          action="Reset demo data"
          onClose={() => setResetOpen(false)}
          onConfirm={() => {
            resetDemo();
            setResetOpen(false);
            void navigate('/board');
            notify('Demo data reset.');
          }}
        />
      )}
    </div>
  );
}
