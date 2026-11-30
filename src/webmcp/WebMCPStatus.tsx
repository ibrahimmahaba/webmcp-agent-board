import { Alert, Button, Drawer, FormControlLabel, IconButton, Switch } from '@mui/material';
import { Braces, ChevronDown, Plug, Radio, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useUIStore } from '../store/uiStore';
import { useWebMCPStatus } from './WebMCPProvider';

export function WebMCPStatus() {
  const { enabled, supported, registered, registrations } = useWebMCPStatus();
  const executions = useUIStore((state) => state.executions);
  const [open, setOpen] = useState(false);
  const active = supported && enabled && registered > 0;

  return (
    <>
      <button
        className={`integration-button ${active ? 'integration-active' : ''}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Plug size={16} />
        <span>WebMCP</span>
        <span className="integration-dot" />
        <span className="integration-count">{registered} tools</span>
        <ChevronDown size={14} />
      </button>
      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: { role: 'dialog', 'aria-labelledby': 'webmcp-title', 'aria-modal': true },
        }}
      >
        <section className="integration-panel">
          <header className="integration-header">
            <div>
              <Radio size={20} />
              <h2 id="webmcp-title">WebMCP integration</h2>
            </div>
            <IconButton aria-label="Close WebMCP panel" onClick={() => setOpen(false)}>
              <X size={20} />
            </IconButton>
          </header>
          <div className="integration-body">
            <FormControlLabel
              control={
                <Switch
                  checked={enabled}
                  onChange={(event) =>
                    useUIStore.setState({ integrationEnabled: event.target.checked })
                  }
                />
              }
              label="Enable WebMCP Integration"
            />
            <dl className="integration-stats">
              <div>
                <dt>Browser support</dt>
                <dd>{supported ? 'Available' : 'Unavailable'}</dd>
              </div>
              <div>
                <dt>Integration</dt>
                <dd>{enabled ? 'Enabled' : 'Disabled'}</dd>
              </div>
              <div>
                <dt>Registered tools</dt>
                <dd>
                  {registered} / {registrations.length}
                </dd>
              </div>
            </dl>
            {!supported && (
              <Alert severity="info">
                In a compatible Chrome build, enable the WebMCP testing flag at{' '}
                <code>chrome://flags/#enable-webmcp-testing</code>, relaunch Chrome, and reopen
                AgentBoard on localhost.
              </Alert>
            )}
            <details className="tool-list">
              <summary>Application tools</summary>
              <ul>
                {registrations.map(({ name, registered, error }) => (
                  <li key={name}>
                    <div>
                      <code>{name}</code>
                      <span>
                        {error
                          ? 'Error'
                          : registered
                            ? 'Registered'
                            : !enabled
                              ? 'Disabled'
                              : supported
                                ? 'Registering'
                                : 'Unavailable'}
                      </span>
                    </div>
                    {error && <p role="alert">{error.message}</p>}
                  </li>
                ))}
              </ul>
            </details>
            <details className="execution-log" open>
              <summary>
                <Braces size={17} /> Execution log <span>{executions.length}</span>
              </summary>
              <div className="log-toolbar">
                <span>Latest 100 calls</span>
                <Button
                  size="small"
                  startIcon={<Trash2 size={14} />}
                  disabled={!executions.length}
                  onClick={() => useUIStore.setState({ executions: [] })}
                >
                  Clear history
                </Button>
              </div>
              {!executions.length && (
                <p className="log-empty">Tool calls from the Inspector will appear here.</p>
              )}
              {executions.map(({ id, timestamp, toolName, input, durationMs, result }) => (
                <details className="log-entry" key={id}>
                  <summary>
                    <time dateTime={timestamp} title={timestamp}>
                      {new Date(timestamp).toLocaleTimeString()}
                    </time>
                    <code>{toolName}</code>
                    <span className={result.success ? 'log-success' : 'log-error'}>
                      {result.success ? 'Success' : 'Error'}
                    </span>
                  </summary>
                  <div className="log-content">
                    <p>
                      {result.message} <span>· {durationMs.toFixed(1)} ms</span>
                    </p>
                    <h3>Arguments</h3>
                    <pre>{JSON.stringify(input, null, 2)}</pre>
                    <h3>Result</h3>
                    <pre>{JSON.stringify(result, null, 2)}</pre>
                  </div>
                </details>
              ))}
            </details>
          </div>
        </section>
      </Drawer>
    </>
  );
}
