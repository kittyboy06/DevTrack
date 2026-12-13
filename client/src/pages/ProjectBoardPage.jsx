import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '../app/AppShell.jsx';
import { useAuth } from '../app/AuthContext.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { orgApi, projectApi, taskApi, teamApi } from '../api/resources.js';
import { EmptyState, ErrorBanner, LoadingState } from '../components/FeedbackStates.jsx';
import {
  PriorityLabel,
  StatusDotLabel,
  TASK_STATUS_META,
  formatUtcDate,
  isTaskOverdue
} from '../components/StatusBadge.jsx';
import { ProjectModal } from '../features/ProjectModal.jsx';
import { TaskModal } from '../features/TaskModal.jsx';
import { NoWorkspaceState } from '../features/NoWorkspaceState.jsx';

const COLUMNS = ['backlog', 'todo', 'in-progress', 'in-review', 'done'];

export default function ProjectBoardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeOrgId, isLeadOrAdmin } = useOrg();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [teams, setTeams] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('todo');

  const loadBoard = useCallback(async () => {
    if (!activeOrgId || !id) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [projRes, taskRes, teamRes, memRes] = await Promise.all([
        projectApi.get(id),
        taskApi.list({
          project: id,
          search,
          assignee: assigneeFilter,
          priority: priorityFilter,
          limit: 50
        }),
        teamApi.list(activeOrgId),
        orgApi.listMembers(activeOrgId)
      ]);
      setProject(projRes.data);
      setTasks(taskRes.data || []);
      setTeams(teamRes.data || []);
      setMembers(memRes.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId, id, search, assigneeFilter, priorityFilter]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const grouped = useMemo(() => {
    const map = Object.fromEntries(COLUMNS.map((c) => [c, []]));
    for (const task of tasks) {
      if (map[task.status]) {
        map[task.status].push(task);
      }
    }
    return map;
  }, [tasks]);

  const handleQuickStatus = async (taskId, nextStatus) => {
    setError(null);
    try {
      await taskApi.update(taskId, { status: nextStatus });
      await loadBoard();
    } catch (err) {
      setError(err);
    }
  };

  const handleArchiveProject = async () => {
    if (!project) return;
    setError(null);
    try {
      await projectApi.archive(project._id);
      navigate('/projects');
    } catch (err) {
      setError(err);
    }
  };

  return (
    <AppShell
      title={project ? project.name : 'Project board'}
      headerActions={
        project && isLeadOrAdmin && !project.isArchived ? (
          <>
            <button
              type="button"
              className="dt-btn dt-btn-secondary"
              onClick={() => setEditProjectOpen(true)}
            >
              Edit project
            </button>
            <button
              type="button"
              className="dt-btn dt-btn-secondary dt-danger-text"
              onClick={handleArchiveProject}
            >
              Archive
            </button>
            <button
              type="button"
              className="dt-btn dt-btn-primary"
              onClick={() => {
                setSelectedTask(null);
                setDefaultStatus('todo');
                setTaskModalOpen(true);
              }}
            >
              + Add task
            </button>
          </>
        ) : null
      }
    >
      {!activeOrgId ? (
        <NoWorkspaceState />
      ) : loading && !project ? (
        <LoadingState message="Loading project board..." />
      ) : error && !project ? (
        <div className="dt-col-stack">
          <ErrorBanner error={error} onRetry={loadBoard} />
          <EmptyState
            title="Project unavailable"
            description="This project could not be loaded or is not accessible in the selected organization."
            actionLabel="Back to projects"
            onAction={() => navigate('/projects')}
          />
        </div>
      ) : project ? (
        <>
          <div className="dt-breadcrumb-bar">
            <div className="dt-breadcrumb">
              <Link to="/projects">Projects</Link>
              <span>/</span>
              <span>{project.name}</span>
              {project.isArchived && <span className="dt-muted">(Archived)</span>}
            </div>
            <div className="dt-project-meta">
              <span className="dt-secondary">{project.team?.name}</span>
              <StatusDotLabel status={project.status} type="project" />
              <span className="mono-num dt-muted">
                Target: {formatUtcDate(project.targetDate)}
              </span>
            </div>
          </div>

          {project.description && (
            <p className="dt-secondary" style={{ margin: 0 }}>
              {project.description}
            </p>
          )}

          <section className="dt-card dt-filter-bar">
            <input
              type="search"
              aria-label="Search project tasks"
              className="dt-input dt-search-input"
              placeholder="Search tasks"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filter by assignee"
              className="dt-select"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
            >
              <option value="">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by priority"
              className="dt-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            {(search || assigneeFilter || priorityFilter) && (
              <button
                type="button"
                className="dt-link-btn"
                onClick={() => {
                  setSearch('');
                  setAssigneeFilter('');
                  setPriorityFilter('');
                }}
              >
                Clear filters
              </button>
            )}
          </section>

          <ErrorBanner error={error} />

          <div className="dt-board">
            {COLUMNS.map((colKey) => {
              const colTasks = grouped[colKey] || [];
              const colMeta = TASK_STATUS_META[colKey];
              return (
                <section key={colKey} className="dt-board-col">
                  <div className="dt-board-col-head">
                    <span className="status-inline">
                      <span className="status-dot" style={{ backgroundColor: colMeta.color }} />
                      <span className="dt-col-title">{colMeta.label}</span>
                    </span>
                    <span className="mono-num dt-muted">{colTasks.length}</span>
                  </div>

                  <div className="dt-board-cards">
                    {colTasks.length === 0 ? (
                      <div className="dt-col-empty">No tasks</div>
                    ) : (
                      colTasks.map((task) => {
                        const overdue = isTaskOverdue(task);
                        const canQuickChange =
                          !project.isArchived &&
                          (isLeadOrAdmin || task.assignee?._id === user?._id);
                        return (
                          <article key={task._id} className="dt-task-card">
                            <button
                              type="button"
                              className="dt-task-card-btn"
                              onClick={() => {
                                setSelectedTask(task);
                                setTaskModalOpen(true);
                              }}
                            >
                              <div className="dt-task-card-title">{task.title}</div>
                            </button>
                            <div className="dt-task-card-meta">
                              <PriorityLabel priority={task.priority} />
                              <span
                                className={`mono-num dt-nowrap ${overdue ? 'dt-danger-text' : 'dt-muted'}`}
                              >
                                {formatUtcDate(task.dueDate)}
                              </span>
                            </div>
                            <div className="dt-task-card-foot">
                              <span className="dt-muted">
                                {task.assignee?.name || 'Unassigned'}
                              </span>
                              {canQuickChange && (
                                <select
                                  aria-label={`Change status for ${task.title}`}
                                  className="dt-inline-select"
                                  value={task.status}
                                  onChange={(e) => handleQuickStatus(task._id, e.target.value)}
                                >
                                  {COLUMNS.map((s) => (
                                    <option key={s} value={s}>
                                      {TASK_STATUS_META[s].label}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : null}

      <ProjectModal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
        teams={teams}
        onSaved={loadBoard}
      />

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        task={selectedTask}
        defaultProjectId={project?._id}
        defaultStatus={defaultStatus}
        projects={project ? [project] : []}
        members={members}
        onSaved={loadBoard}
      />
    </AppShell>
  );
}
