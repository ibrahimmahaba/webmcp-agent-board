import { Chip } from '@mui/material';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { UNASSIGNED, type BoardFilters as Filters } from '../../models/board-filters';
import {
  priorities,
  priorityNames,
  statuses,
  statusNames,
  taskTypes,
  typeNames,
} from '../../models/task';
import { changeBoardFilter, clearBoardFilters } from '../../services/boardService';
import { teamMembers } from '../../services/teamService';
import { Select } from '../common/Controls';

interface Props {
  filters: Filters;
  labels: string[];
  matchingCount: number;
  totalCount: number;
}

export function BoardFilters({ filters, labels, matchingCount, totalCount }: Props) {
  const assignees = [{ id: UNASSIGNED, name: 'Unassigned' }, ...teamMembers];
  const active = [
    ['search', filters.search && `Search: ${filters.search}`],
    ['priority', filters.priority && priorityNames[filters.priority]],
    ['assigneeId', assignees.find(({ id }) => id === filters.assigneeId)?.name],
    ['status', filters.status && statusNames[filters.status]],
    ['type', filters.type && typeNames[filters.type]],
    ['label', filters.label && `#${filters.label}`],
    ['overdueOnly', filters.overdueOnly && 'Overdue only'],
  ] as const;
  const hasActiveFilters = active.some(([, label]) => label);

  return (
    <section className="filter-panel" aria-label="Board filters">
      <div className="filter-heading">
        <span>
          <SlidersHorizontal size={16} /> Filters
        </span>
        <div className="filter-heading-actions">
          <span className="live-count" role="status">
            <strong>{matchingCount}</strong> of {totalCount} tasks
          </span>
          <button className="quiet-button" disabled={!hasActiveFilters} onClick={clearBoardFilters}>
            <X size={14} /> Clear all filters
          </button>
        </div>
      </div>
      <div className="filter-controls">
        <label className="search-control">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search tasks"
            placeholder="Search tasks…"
            maxLength={200}
            value={filters.search ?? ''}
            onChange={(e) => changeBoardFilter('search', e.target.value)}
          />
        </label>
        <Select
          label="Filter by priority"
          hideLabel
          value={filters.priority ?? ''}
          onChange={(e) =>
            changeBoardFilter('priority', (e.target.value || undefined) as Filters['priority'])
          }
        >
          <option value="">Priority</option>
          {priorities.map((key) => (
            <option key={key} value={key}>
              {priorityNames[key]}
            </option>
          ))}
        </Select>
        <Select
          label="Filter by assignee"
          hideLabel
          value={filters.assigneeId ?? ''}
          onChange={(e) => changeBoardFilter('assigneeId', e.target.value || undefined)}
        >
          <option value="">Assignee</option>
          {assignees.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
        <Select
          label="Filter by status"
          hideLabel
          value={filters.status ?? ''}
          onChange={(e) =>
            changeBoardFilter('status', (e.target.value || undefined) as Filters['status'])
          }
        >
          <option value="">Status</option>
          {statuses.map((key) => (
            <option key={key} value={key}>
              {statusNames[key]}
            </option>
          ))}
        </Select>
        <Select
          label="Filter by type"
          hideLabel
          value={filters.type ?? ''}
          onChange={(e) =>
            changeBoardFilter('type', (e.target.value || undefined) as Filters['type'])
          }
        >
          <option value="">Type</option>
          {taskTypes.map((key) => (
            <option key={key} value={key}>
              {typeNames[key]}
            </option>
          ))}
        </Select>
        <Select
          label="Filter by label"
          hideLabel
          value={filters.label ?? ''}
          onChange={(e) => changeBoardFilter('label', e.target.value || undefined)}
        >
          <option value="">Label</option>
          {[...new Set([...labels, ...(filters.label ? [filters.label] : [])])].map((label) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </Select>
        <label className="overdue-control">
          <input
            type="checkbox"
            checked={filters.overdueOnly ?? false}
            onChange={(e) => changeBoardFilter('overdueOnly', e.target.checked)}
          />{' '}
          Overdue only
        </label>
      </div>
      {hasActiveFilters && (
        <div className="active-filters">
          {active.map(
            ([key, label]) =>
              label && (
                <Chip
                  key={key}
                  size="small"
                  label={label}
                  aria-label={`Remove filter ${label}`}
                  onDelete={() => changeBoardFilter(key, undefined)}
                />
              ),
          )}
        </div>
      )}
    </section>
  );
}
