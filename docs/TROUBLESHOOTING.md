# Troubleshooting AgentBoard

| Symptom                                | What to check                                                                                                                                                                                                                                  |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WebMCP API unavailable                 | Open `chrome://version`, confirm the Chrome build supports `document.modelContext`, and follow the flag steps in the README.                                                                                                                   |
| Old Chrome or missing flag             | Update Chrome and open `chrome://flags/#enable-webmcp-testing`. Enable the flag and relaunch. Chrome’s updates page tracks the API changes. [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates)                          |
| Insecure context                       | Use the top-level localhost tab from `npm run dev` or HTTPS. In the console, verify `isSecureContext` is `true`.                                                                                                                               |
| Inspector shows zero tools             | Click the AgentBoard browser tab, open its WebMCP panel, and verify that the toggle is on and the panel reports 12 registrations. Reopen or refresh the Inspector while the app tab is active.                                                 |
| Registration errors                    | Expand **Application tools** to read the error. Use a top-level tab on localhost. An embed may have a permissions policy that prevents registration.                                                                                           |
| Duplicate registrations                | Keep one app-wide provider, use the hook’s `enabled` option, and remove any manual registrations added during experimentation. Reload and check for 12 unique names.                                                                           |
| Stale React state or no visible update | Check whether the call was `get_tasks` (a query) or `filter_board` (a UI update). Check the execution log. Ensure tools use shared services and components subscribe to the correct store. A created task may be hidden by the active filters. |
| Invalid schema                         | Inspect `inputSchema` in the browser. Keep it JSON-serializable, with an object root, flat properties, valid enum values, and a `required` list for mandatory fields.                                                                          |
| `[MaxDepth]` or serialization errors   | Update the Inspector, try a narrower `get_tasks` query, and compare with native execution. Use the returned text block to inspect the JSON payload.                                                                                            |
| Gemini quota error                     | Try a manual call in the Inspector first. Check the Google AI Studio project’s usage and rate limits, and retry when quota is available. [Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits)                               |
| Unsupported Gemini model               | Choose a model offered by the Inspector that supports function calling and is available to your key. [Gemini models](https://ai.google.dev/gemini-api/docs/models)                                                                             |
| Invalid tool arguments                 | Expand the failed call in the execution log. Use exact IDs and enum values. Use `UNASSIGNED` for no owner and `NONE` to clear a due date through an agent mutation.                                                                            |
| LocalStorage changes seem missing      | Confirm the same browser profile and origin. `localhost` and `127.0.0.1` have distinct storage, as do different ports. Check that browser storage is enabled. In DevTools, inspect `agentboard.tasks.v1` under Application → Local Storage.    |
| Resetting demo data                    | Click **Reset demo data** in the workspace sidebar and confirm. This restores all 24 tasks and the ID counter and clears active filters and tool history.                                                                                      |

## Native DevTools check

1. Start the app on localhost and open it in compatible Chrome with the WebMCP flag enabled.
2. Open the Dashboard. Confirm that AgentBoard’s WebMCP panel reports 12 registered tools.
3. Open DevTools → Console in the AgentBoard tab and run this snippet.

```js
const registry = document.modelContext;
if (!registry?.getTools || !registry.executeTool) throw new Error('WebMCP API unavailable');
const tools = await registry.getTools();
console.table(tools.map(({ name, description }) => ({ name, description })));
const filter = tools.find(({ name }) => name === 'filter_board');
if (!filter) throw new Error('filter_board is unregistered');
const raw = await registry.executeTool(filter, { priority: 'HIGH', status: 'TODO' });
const response = typeof raw === 'string' ? JSON.parse(raw) : raw;
console.log(JSON.parse(response.content[0].text));
```

4. After a demo reset, expect `DEV-001`, `DEV-005`, and `DEV-009`. The browser should switch to the board with High and To Do filters, 3 of 24 cards, and a success entry in the execution log. Invoke `get_tasks` with different filters and check that the three cards stay visible.
5. Run `update_task_status` with `{ taskId: 'DEV-999', status: 'DONE' }` using the same discovery and execution pattern. Expect an error with code `TASK_NOT_FOUND` and a failed log entry.
6. Disable the integration in the panel, rerun `registry.getTools()`, and check that AgentBoard’s 12 names disappear. Re-enable and discover fresh tool handles. Navigate between the Board and Dashboard and verify 12 unique registrations throughout.

If the native API is absent, investigate Chrome and the context. If discovery or execution fails in DevTools, inspect registration and tool errors in the app. If DevTools succeeds and the Inspector fails, check the extension and its tab selection. If manual Inspector calls work, check Gemini’s configuration, quota, and tool selection. [Chrome imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)

## Inspector and Gemini verification checklist

- Install the Chrome-linked Inspector extension and open its side panel on the AgentBoard tab.
- Discover 12 tools and manually execute `filter_board` with `{"priority":"HIGH","status":"TODO"}`.
- Clear the filters, add your Gemini API key in the extension, and choose an available function-calling model. Run scenarios 2 and 3 from the [demo prompts](DEMO_PROMPTS.md). Compare structured read-only results with the visible board change.
- Run the workload and assignment scenario. Check the bug’s owner and the Dashboard count. Expand the tool log to compare actual call order with the example.
- Toggle the integration off and on, then verify tool discovery in the Inspector.
