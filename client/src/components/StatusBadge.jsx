export const TASK_STATUS_META = {
  backlog: { label: 'Backlog', color: 'var(--status-backlog)' },
  todo: { label: 'To do', color: 'var(--status-todo)' },
  'in-progress': { label: 'In progress', color: 'var(--status-in-progress)' },
  'in-review': { label: 'In review', color: 'var(--status-in-review)' },
  done: { label: 'Done', color: 'var(--status-done)' }
};

export const PROJECT_STATUS_META = {
  planned: { label: 'Planned', color: 'var(--status-backlog)' },
  active: { label: 'Active', color: 'var(--status-in-progress)' },
  paused: { label: 'Paused', color: 'var(--status-in-review)' },
  complete: { label: 'Complete', color: 'var(--status-done)' }
};

export const PRIORITY_META = {
  low: { label: 'Low', className: 'priority-low' },
  medium: { label: 'Medium', className: 'priority-medium' },
  high: { label: 'High', className: 'priority-high' }
};

export function StatusDotLabel({ status, type = 'task' }) {
  const map = type === 'project' ? PROJECT_STATUS_META : TASK_STATUS_META;
  const meta = map[status] || { label: status, color: 'var(--text-muted)' };
  return (
    <span className="status-inline">
      <span className="status-dot" style={{ backgroundColor: meta.color }} />
      <span>{meta.label}</span>
    </span>
  );
}

export function PriorityLabel({ priority }) {
  const meta = PRIORITY_META[priority] || { label: priority, className: '' };
  return <span className={`priority-text ${meta.className}`}>{meta.label}</span>;
}

export function formatUtcDate(value) {
  if (!value) {
    return '—';
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return '—';
  }
  return d.toISOString().slice(0, 10);
}

export function isTaskOverdue(task) {
  if (!task?.dueDate || task.status === 'done') {
    return false;
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  return formatUtcDate(task.dueDate) < todayStr;
}
