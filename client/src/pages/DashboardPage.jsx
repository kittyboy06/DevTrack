import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../app/AppShell.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { dashboardApi, teamApi } from '../api/resources.js';
import { EmptyState, ErrorBanner, LoadingState } from '../components/FeedbackStates.jsx';
import { StatusDotLabel, TASK_STATUS_META, formatUtcDate } from '../components/StatusBadge.jsx';
import { NoWorkspaceState } from '../features/NoWorkspaceState.jsx';
import { ProjectModal } from '../features/ProjectModal.jsx';

const STATUS_KEYS = ['backlog', 'todo', 'in-progress', 'in-review', 'done'];

function formatRelative(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return formatUtcDate(dateStr);
}

export default function DashboardPage() {
  const { activeOrgId, isAdmin, isLeadOrAdmin } = useOrg();
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!activeOrgId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [dashRes, teamRes] = await Promise.all([
        dashboardApi.summary(selectedTeam ? { team: selectedTeam } : {}),
        teamApi.list(activeOrgId)
      ]);
      setData(dashRes.data);
      setTeams(teamRes.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId, selectedTeam]);

  useEffect(() => {
    setSelectedTeam('');
  }, [activeOrgId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalTasks = data?.tasks?.total || 0;
  const doneCount = data?.tasks?.byStatus?.done || 0;
  const donePct = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  return (
    <AppShell
      title="Workspace dashboard"
      headerActions={
        activeOrgId ? (
          <>
            <label htmlFor="dash-team-filter" className="dt-sr-only">
              Filter by team
            </label>
            <select
              id="dash-team-filter"
              className="dt-select"
              value={selectedTeam}
              onChange={(e) => setSelectedTeam(e.target.value)}
            >
              <option value="">All teams</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
            {isLeadOrAdmin && (
              <button
                type="button"
                className="dt-btn dt-btn-primary"
                onClick={() => setProjectModalOpen(true)}
              >
                + New project
              </button>
            )}
          </>
        ) : null
      }
    >
      {!activeOrgId ? (
        <NoWorkspaceState />
      ) : loading && !data ? (
        <LoadingState message="Loading workspace dashboard..." />
      ) : (
        <>
          <ErrorBanner error={error} onRetry={loadDashboard} />
          {data && (
            <>
              <section aria-label="Workspace metrics" className="dt-kpi-grid">
                <div className="dt-card dt-stat-card">
                  <span className="dt-stat-label">Active projects</span>
                  <span className="dt-stat-value mono-num">{data.projects.active}</span>
                  <span className="dt-muted">
                    {data.projects.planned} planned, {data.projects.complete} complete
                  </span>
                </div>
                <div className="dt-card dt-stat-card">
                  <span className="dt-stat-label">Open tasks</span>
                  <span className="dt-stat-value mono-num">{data.tasks.open}</span>
                  <span className="dt-muted">
                    {data.tasks.byStatus['in-progress']} in progress
                  </span>
                </div>
                <div className="dt-card dt-stat-card">
                  <span className="dt-stat-label">Overdue tasks</span>
                  <span
                    className={`dt-stat-value mono-num${data.tasks.overdue > 0 ? ' dt-danger-text' : ''}`}
                  >
                    {data.tasks.overdue}
                  </span>
                  <span className="dt-muted">Open past UTC due date</span>
                </div>
                <div className="dt-card dt-stat-card">
                  <span className="dt-stat-label">Completed tasks</span>
                  <span className="dt-stat-value mono-num">{doneCount}</span>
                  <span className="dt-muted">
                    {donePct}% of {totalTasks} tracked
                  </span>
                </div>
              </section>

              {data.projects.total === 0 ? (
                <EmptyState
                  title="No projects in this workspace yet"
                  description={
                    teams.length === 0 && isAdmin
                      ? 'Start by creating a team on the Teams page, then add your first project.'
                      : isLeadOrAdmin
                        ? 'Create a project to organize tasks and track team progress.'
                        : 'Projects created by your leads will appear here.'
                  }
                  actionLabel={isLeadOrAdmin && teams.length > 0 ? 'Create project' : undefined}
                  onAction={
                    isLeadOrAdmin && teams.length > 0 ? () => setProjectModalOpen(true) : undefined
                  }
                />
              ) : (
                <div className="dt-dash-split">
                  <div className="dt-col-stack">
                    <section className="dt-card">
                      <div className="dt-card-head">
                        <h2 className="dt-card-title">Tasks by status</h2>
                        <span className="dt-muted mono-num">{totalTasks} total</span>
                      </div>
                      <div className="dt-seg-bar" role="img" aria-label="Task status distribution">
                        {totalTasks === 0 ? (
                          <div style={{ width: '100%', background: 'var(--bg-raised)' }} />
                        ) : (
                          STATUS_KEYS.map((key) => {
                            const count = data.tasks.byStatus[key] || 0;
                            if (count === 0) return null;
                            return (
                              <div
                                key={key}
                                style={{
                                  width: `${(count / totalTasks) * 100}%`,
                                  backgroundColor: TASK_STATUS_META[key].color
                                }}
                                title={`${TASK_STATUS_META[key].label}: ${count}`}
                              />
                            );
                          })
                        )}
                      </div>
                      <div className="dt-status-grid">
                        {STATUS_KEYS.map((key) => (
                          <div key={key} className="dt-status-cell">
                            <StatusDotLabel status={key} />
                            <span className="dt-status-count mono-num">
                              {data.tasks.byStatus[key] || 0}
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="dt-card dt-table-card">
                      <div className="dt-card-head">
                        <h2 className="dt-card-title">Active projects</h2>
                        <Link to="/projects" className="dt-card-link">
                          View all
                        </Link>
                      </div>
                      {data.activeProjects.length === 0 ? (
                        <div style={{ padding: '0 20px 20px' }}>
                          <p className="dt-muted" style={{ margin: 0 }}>
                            No planned or active projects match this filter.
                          </p>
                        </div>
                      ) : (
                        <div className="dt-table-wrap">
                          <table className="dt-table">
                            <thead>
                              <tr>
                                <th>Project</th>
                                <th>Team</th>
                                <th>Status</th>
                                <th>Target date</th>
                                <th className="dt-right">Completed</th>
                              </tr>
                            </thead>
                            <tbody>
                              {data.activeProjects.map((proj) => (
                                <tr key={proj._id}>
                                  <td>
                                    <Link to={`/projects/${proj._id}`} className="dt-row-link">
                                      {proj.name}
                                    </Link>
                                  </td>
                                  <td className="dt-secondary">{proj.team?.name || '—'}</td>
                                  <td>
                                    <StatusDotLabel status={proj.status} type="project" />
                                  </td>
                                  <td className="mono-num dt-secondary dt-nowrap">
                                    {formatUtcDate(proj.targetDate)}
                                  </td>
                                  <td className="dt-right mono-num dt-nowrap">
                                    {proj.taskCounts?.done || 0}/{proj.taskCounts?.total || 0}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>
                  </div>

                  <div className="dt-col-stack">
                    <section className="dt-card">
                      <div className="dt-card-head">
                        <h2 className="dt-card-title">Overdue tasks</h2>
                        <span className="dt-muted mono-num">{data.tasks.overdue}</span>
                      </div>
                      {data.overdueTasks.length === 0 ? (
                        <p className="dt-muted" style={{ margin: 0 }}>
                          No overdue tasks right now.
                        </p>
                      ) : (
                        <div className="dt-list">
                          {data.overdueTasks.map((t) => (
                            <div key={t._id} className="dt-list-item">
                              <div className="dt-item-row">
                                <Link
                                  to={`/projects/${t.project?._id}`}
                                  className="dt-item-title dt-row-link"
                                >
                                  {t.title}
                                </Link>
                                <span className="dt-danger-text mono-num dt-nowrap">
                                  {formatUtcDate(t.dueDate)}
                                </span>
                              </div>
                              <span className="dt-muted">
                                {t.project?.name} · {t.assignee?.name || 'Unassigned'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="dt-card">
                      <div className="dt-card-head">
                        <h2 className="dt-card-title">Recent activity</h2>
                        <Link to="/tasks" className="dt-muted">
                          Tasks
                        </Link>
                      </div>
                      {data.recentActivity.length === 0 ? (
                        <p className="dt-muted" style={{ margin: 0 }}>
                          No activity recorded yet.
                        </p>
                      ) : (
                        <div className="dt-list">
                          {data.recentActivity.map((act) => (
                            <div key={act._id} className="dt-list-item">
                              <span className="dt-item-summary">
                                <strong>{act.actor?.name || 'User'}</strong>: {act.summary}
                              </span>
                              <span className="dt-muted mono-num">
                                {formatRelative(act.createdAt)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      <ProjectModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        teams={teams}
        onSaved={loadDashboard}
      />
    </AppShell>
  );
}
