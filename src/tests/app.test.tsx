import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../app/App';
import { toolNames } from '../webmcp/toolNames';

type RegisteredTool = Parameters<WebMCP.ModelContext['registerTool']>[0];
type RegisterOptions = Parameters<WebMCP.ModelContext['registerTool']>[1];

function fakeNativeRegistry() {
  const registered = new Map<string, RegisteredTool>();
  const registerTool = vi.fn(async (tool: RegisteredTool, options?: RegisterOptions) => {
    if (registered.has(tool.name)) throw new Error('Duplicate registration');
    registered.set(tool.name, tool);
    options?.signal?.addEventListener('abort', () => registered.delete(tool.name), { once: true });
  });
  Object.defineProperty(document, 'modelContext', {
    configurable: true,
    value: { registerTool },
  });
  return {
    registered,
    async execute(name: string, input: Record<string, unknown>) {
      const tool = registered.get(name);
      if (!tool) throw new Error(`Missing tool ${name}`);
      return act(async () => {
        await tool.execute(input, { signal: new AbortController().signal });
      });
    },
  };
}

function openApp(path = '/board') {
  return render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </StrictMode>,
  );
}

afterEach(() => Reflect.deleteProperty(document, 'modelContext'));

describe('application and tool registration', () => {
  it('shows and clears native tool-driven filters on the board after navigation', async () => {
    const { registered, execute } = fakeNativeRegistry();
    openApp('/dashboard');
    await waitFor(() => expect(registered.size).toBe(12));
    expect(screen.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
    await execute(toolNames.filterBoard, { priority: 'HIGH', status: 'TODO' });
    expect(await screen.findByRole('heading', { name: 'Kanban board', level: 1 })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Filter by priority' })).toHaveValue('HIGH');
    expect(screen.getByRole('combobox', { name: 'Filter by status' })).toHaveValue('TODO');
    expect(
      within(screen.getByRole('region', { name: 'Board filters' })).getByRole('status'),
    ).toHaveTextContent('3 of 24 tasks');
    expect(screen.getAllByRole('article')).toHaveLength(3);
    await execute(toolNames.clearBoardFilters, {});
    expect(screen.getAllByRole('article')).toHaveLength(24);
    expect(registered.size).toBe(12);
  });

  it('moves cards in the rendered UI and re-registers exactly once when toggled', async () => {
    const user = userEvent.setup();
    const { registered, execute } = fakeNativeRegistry();
    const view = openApp();
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /WebMCP.*12 tools/ })).toBeVisible(),
    );
    await execute(toolNames.updateTaskStatus, { taskId: 'DEV-001', status: 'DONE' });
    expect(
      within(screen.getByRole('region', { name: 'Done' })).getByRole('article', {
        name: 'DEV-001',
      }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: /WebMCP.*12 tools/ }));
    const toggle = screen.getByLabelText('Enable WebMCP Integration');
    await user.click(toggle);
    await waitFor(() => expect(registered.size).toBe(0));
    await user.click(toggle);
    await waitFor(() => expect(registered.size).toBe(12));
    expect(
      within(screen.getByText('Execution log').closest('details')!).getByText('update_task_status'),
    ).toBeVisible();
    view.unmount();
    expect(registered.size).toBe(0);
  });

  it('keeps task creation and deletion working without the WebMCP API', async () => {
    const user = userEvent.setup();
    openApp();
    await user.click(screen.getByRole('button', { name: 'New task' }));
    await user.type(screen.getByRole('textbox', { name: 'Title' }), 'Workshop manual task');
    await user.click(screen.getByRole('button', { name: 'Create task' }));
    await user.click(await screen.findByRole('link', { name: 'Workshop manual task' }));
    expect(
      await screen.findByRole('heading', { name: 'Workshop manual task', level: 1 }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Delete task' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete task' }),
    );
    expect(await screen.findByRole('heading', { name: 'Kanban board', level: 1 })).toBeVisible();
    expect(screen.queryByRole('link', { name: 'Workshop manual task' })).toBeNull();
  });
});
