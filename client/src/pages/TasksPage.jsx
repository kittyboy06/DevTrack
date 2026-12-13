import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../app/AppShell.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { orgApi, projectApi, taskApi, teamApi } from '../api/resources.js';
import { EmptyState, ErrorBanner, LoadingState } from '../components/FeedbackStates.jsx';
import {
  PriorityLabel,
  StatusDotLabel,
  formatUtcDate,
  isTaskOverdue
} from '../components/StatusBadge.jsx';
import { NoWorkspaceState } from '../features/NoWorkspaceState.jsx';
import { TaskModal } from '../features/TaskModal.jsx';

export default function TasksPage() {
  const { activeOrgId, isLeadOrAdmin } = useOrg();

  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dueFilter, setDueFilter] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sort, setSort] = useState('-updatedAt');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const hasActiveFilters = Boolean(
    search ||
      projectFilter ||
      teamFilter ||
      assigneeFilter ||
      statusFilter ||
      priorityFilter ||
      dueFilter ||
      includeArchived
  );

  const clearFilters = () => {
    setSearch('');
    setProjectFilter('');
    setTeamFilter('');
    setAssigneeFilter('');
    setStatusFilter('');
    setPriorityFilter('');
    setDueFilter('');
    setIncludeArchived(false);
    setPage(1);
  };

  const loadMetadata = useCallback(async () => {
    if (!activeOrgId) {
      return;
    }
    try {
      const [projRes, teamRes, memRes] = await Promise.all([
        projectApi.list({ includeArchived: 'true', limit: 50 }),
        teamApi.list(activeOrgId),
        orgApi.listMembers(activeOrgId)
      ]);
      setProjects(projRes.data || []);
      setTeams(teamRes.data || []);
      setMembers(memRes.data || []);
    } catch {
      // Main task fetch reports any blocking connectivity/auth errors
    }
  }, [activeOrgId]);

  const loadTasks = useCallback(async () => {
    if (!activeOrgId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await taskApi.list({
        search,
        project: projectFilter,
        team: teamFilter,
        assignee: assigneeFilter,
        status: statusFilter,
        priority: priorityFilter,
        due: dueFilter,
        includeArchived: includeArchived ? 'true' : undefined,
        sort,
        page,
        limit: 20
      });
      setTasks(res.data || []);
      setMeta(res.meta || { page: 1, limit: 20, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [
    activeOrgId,
    search,
    projectFilter,
    teamFilter,
    assigneeFilter,
    statusFilter,
    priorityFilter,
    dueFilter,
    includeArchived,
    sort,
    page
  ]);

  useEffect(() => {
    clearFilters();
    loadMetadata();
  }, [activeOrgId, loadMetadata]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const activeProjectsExist = projects.some((p) => !p.isArchived);

  return (
    <AppShell
      title="Tasks"
      headerActions={
        activeOrgId ? (
          <>
            <span className="dt-muted mono-num">{meta.total} matching</span>
            {isLeadOrAdmin && activeProjectsExist && (
              <button
                type="button"
                className="dt-btn dt-btn-primary"
                onClick={() => {
                  setSelectedTask(null);
                  setModalOpen(true);
                }}
              >
                + New task
              </button>
            )}
          </>
        ) : null
      }
    >
      {!activeOrgId ? (
        <NoWorkspaceState />
      ) : (
        <>
          <section className="dt-card dt-filter-bar">
            <input
              type="search"
              aria-label="Search title or description"
              className="dt-input dt-search-input"
              placeholder="Search title or description"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

            <select
              aria-label="Filter by project"
              className="dt-select"
              value={projectFilter}
              onChange={(e) => {
                setProjectFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Project: All</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by team"
              className="dt-select"
              value={teamFilter}
              onChange={(e) => {
                setTeamFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Team: All</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by assignee"
              className="dt-select"
              value={assigneeFilter}
              onChange={(e) => {
                setAssigneeFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Assignee: All</option>
              <option value="unassigned">Unassigned</option>
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              className="dt-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Status: All</option>
              <option value="backlog">Backlog</option>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="in-review">In review</option>
              <option value="done">Done</option>
            </select>

            <select
              aria-label="Filter by priority"
              className="dt-select"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Priority: All</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter by due state"
              className="dt-select"
              value={dueFilter}
              onChange={(e) => {
                setDueFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Due: All</option>
              <option value="overdue">Overdue</option>
              <option value="upcoming">Upcoming</option>
            </select>

            <select
              aria-label="Sort tasks"
              className="dt-select"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="-updatedAt">Recently updated</option>
              <option value="dueDate">Due date (earliest)</option>
              <option value="-dueDate">Due date (latest)</option>
              <option value="-createdAt">Newest created</option>
            </select>

            <label className="dt-check-inline">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => {
                  setIncludeArchived(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Archived projects</span>
            </label>

            {hasActiveFilters && (
              <button type="button" className="dt-link-btn" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </section>

          <ErrorBanner error={error} onRetry={loadTasks} />

          {loading ? (
            <LoadingState message="Loading tasks..." />
          ) : tasks.length === 0 ? (
            <EmptyState
              title={hasActiveFilters ? 'No tasks match your filters' : 'No tasks yet'}
              description={
                hasActiveFilters
                  ? 'Try broadening your search or clearing the active filters.'
                  : activeProjectsExist
                    ? 'Create a task inside an active project to start tracking work.'
                    : 'Create an active project first before adding tasks.'
              }
              actionLabel={
                hasActiveFilters
                  ? 'Clear filters'
                  : isLeadOrAdmin && activeProjectsExist
                    ? 'New task'
                    : undefined
              }
              onAction={
                hasActiveFilters
                  ? clearFilters
                  : isLeadOrAdmin && activeProjectsExist
                    ? () => {
                        setSelectedTask(null);
                        setModalOpen(true);
                      }
                    : undefined
              }
            />
          ) : (
            <section className="dt-card dt-table-card">
              <div className="dt-table-wrap">
                <table className="dt-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Project</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Assignee</th>
                      <th>Due date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => {
                      const overdue = isTaskOverdue(t);
                      return (
                        <tr key={t._id}>
                          <td>
                            <button
                              type="button"
                              className="dt-link-btn dt-task-row-btn"
                              onClick={() => {
                                setSelectedTask(t);
                                setModalOpen(true);
                              }}
                            >
                              {t.title}
                            </button>
                          </td>
                          <td>
                            {t.project ? (
                              <Link to={`/projects/${t.project._id}`} className="dt-secondary">
                                {t.project.name}
                              </Link>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="dt-nowrap">
                            <StatusDotLabel status={t.status} />
                          </td>
                          <td>
                            <PriorityLabel priority={t.priority} />
                          </td>
                          <td className="dt-secondary">{t.assignee?.name || 'Unassigned'}</td>
                          <td
                            className={`mono-num dt-nowrap ${overdue ? 'dt-danger-text' : 'dt-muted'}`}
                          >
                            {formatUtcDate(t.dueDate)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="dt-table-foot">
                <span className="dt-muted mono-num">
                  Page {meta.page} of {meta.totalPages}
                </span>
                <div className="dt-pagination-btns">
                  <button
                    type="button"
                    className="dt-btn dt-btn-secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="dt-btn dt-btn-secondary"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        task={selectedTask}
        projects={projects}
        members={members}
        onSaved={loadTasks}
      />
    </AppShell>
  );
}
