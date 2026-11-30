# AgentBoard demo prompts

Start with **Reset demo data** and open AgentBoard in the Inspector. The initial board has 24 tasks. Use the app’s WebMCP panel to inspect actual arguments and results. Gemini chooses the exact order and number of tool calls, so compare outcomes as well as call names.

## 1. Discover tools

**Objective** Identify what the page exposes.

> Tell me what actions you can perform on AgentBoard.

**Expected calls and changes** Inspector discovery, optionally followed by a read-only lookup. The task records, route, and filters stay as they were. Use an enabled integration with 12 tools. Reset is optional.

## 2. Read matching tasks

**Objective** Retrieve a task list using structured criteria.

> Find all high-priority tasks that are currently in To Do.

**Expected calls and changes** `get_tasks` with `HIGH` and `TODO`. From a reset, the result contains `DEV-001`, `DEV-005`, and `DEV-009`. Board controls, task records, and the current route stay as they were. Start on Dashboard or with a different manual filter to emphasize the behavior.

## 3. Filter the visible board

**Objective** Apply the same query to the interface.

> Filter the actual Kanban Board so I can see only high-priority tasks in To Do.

**Expected calls and changes** `filter_board` with `HIGH` and `TODO`. The browser opens the board, shows two active filters, and displays 3 of 24 tasks on the reset seed. Start on Dashboard. Clear filters after the demo or continue to scenario 4.

## 4. Combine criteria

**Objective** Show how AND filtering and filter replacement work.

> Show only bugs assigned to Ahmed that are currently in progress.

**Expected calls and changes** `get_team_members` to resolve Ahmed if needed, followed by `filter_board` with `assigneeId: 'ahmed'`, `type: 'BUG'`, and `status: 'IN_PROGRESS'`. The board shows three chips and two cards, `DEV-002` and `DEV-014`. Use the reset seed, with optional filters active to demonstrate replacement.

## 5. Clear filters

**Objective** Restore the complete board.

> Clear all filters and show me the complete board.

**Expected calls and changes** `clear_board_filters`, or `filter_board` with an empty object. Chips disappear, filter controls reset, and all tasks are visible. Begin with scenario 3 or 4 applied.

## 6. Create a task

**Objective** Demonstrate persistence and visible task creation.

> Create a high-priority feature called Implement Google SSO and assign it to Sarah.

**Expected calls and changes** `get_team_members` as needed, then `create_task`. A new To Do card appears and the toast shows its new ID, `DEV-025` after reset. The seed already has a task with the same title, so identify the new card by ID. Clear filters first and reset after the demo if later counts matter.

## 7. Move multiple tasks

**Objective** Use a read result to drive several writes.

> Find all high-priority tasks in To Do and move them to In Progress.

**Expected calls and changes** `get_tasks` and one `update_task_status` per result. The three seed tasks move to In Progress. If the To Do filter is active, they disappear from the visible board until that filter is cleared. Start from reset and clear filters to show both columns. Reset afterward.

## 8. Assign based on workload

**Objective** Use the agent to compare workloads and select an assignee.

> Check the workload of the team, find the developer with the fewest active tasks, and assign the unassigned critical bug to that developer.

**Expected calls and changes** `get_team_workload`, `get_tasks` with `UNASSIGNED`, `CRITICAL`, and `BUG`, then `assign_task`. After reset, Peter has the lowest active workload at 1, so he takes `DEV-007`. The card owner changes and Peter’s active count increases to 2. Reset before this demo for deterministic results.

## 9. Open a task

**Objective** Navigate from a search result.

> Open the details page of the checkout payment bug.

**Expected calls and changes** `get_tasks` to resolve the ID, then `navigate_to_page` for `TASK_DETAILS` and `DEV-002`. The route becomes `/tasks/DEV-002` and the editor appears. Use the seed or another board containing the task.

## 10. Chain query, updates, and navigation

**Objective** Show a multi-step workflow across the board and dashboard.

> Find all high-priority testing tasks assigned to Mariam, move them to In Review, clear the board filters, and navigate to the dashboard to show me the updated sprint statistics.

**Expected calls and changes** `get_team_members` if needed, `get_tasks`, `update_task_status` for `DEV-005` and `DEV-012`, `clear_board_filters`, `navigate_to_page` with `DASHBOARD`, and `get_sprint_summary`. The tasks move to In Review, filters clear, and the dashboard shows the updated distribution. Reset before and after this workflow.

## 11. Show overdue tasks

**Objective** Demonstrate local-calendar due dates and the overdue filter.

> Filter the board to display only overdue tasks that have not been completed.

**Expected calls and changes** `filter_board` with `overdueOnly: true`. The checkbox and chip activate. Immediately after reset, four tasks are shown, and completed tasks with older due dates stay hidden. Reset just before this demo to re-anchor the date offsets.

## 12. Handle invalid inputs

**Objective** Show an error that the caller can recover from.

In the Inspector’s manual tool form, run `update_task_status` with the arguments below.

```json
{ "taskId": "DEV-999", "status": "DONE" }
```

**Expected calls and changes** The single call returns `TASK_NOT_FOUND`. The board stays intact and the execution log records an error with the arguments and result. Use the reset seed or another board without that ID.
