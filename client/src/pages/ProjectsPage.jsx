import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../app/AppShell.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { projectApi, teamApi } from '../api/resources.js';
import { EmptyState, ErrorBanner, LoadingState } from '../components/FeedbackStates.jsx';
import { StatusDotLabel, formatUtcDate } from '../components/StatusBadge.jsx';
import { NoWorkspaceState } from '../features/NoWorkspaceState.jsx';
import { ProjectModal } from '../features/ProjectModal.jsx';

export default function ProjectsPage() {
  const { activeOrgId, isLeadOrAdmin } = useOrg();
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [teamFilter, setTeamFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const loadProjects = useCallback(async () => {
    if (!activeOrgId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [projRes, teamRes] = await Promise.all([
        projectApi.list({
          team: teamFilter,
          status: statusFilter,
          includeArchived: includeArchived ? 'true' : undefined
        }),
        teamApi.list(activeOrgId)
      ]);
      setProjects(projRes.data || []);
      setTeams(teamRes.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId, teamFilter, statusFilter, includeArchived]);

  useEffect(() => {
    setTeamFilter('');
    setStatusFilter('');
    setIncludeArchived(false);
  }, [activeOrgId]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleArchive = async (projectId) => {
    setError(null);
    try {
      await projectApi.archive(projectId);
      await loadProjects();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <AppShell
      title="Projects"
      headerActions={
        activeOrgId && isLeadOrAdmin ? (
          <button
            type="button"
            className="dt-btn dt-btn-primary"
            onClick={() => {
              setEditingProject(null);
              setModalOpen(true);
            }}
          >
            + New project
          </button>
        ) : null
      }
    >
      {!activeOrgId ? (
        <NoWorkspaceState />
      ) : (
        <>
          <section className="dt-card dt-filter-bar">
            <select
              aria-label="Filter by team"
              className="dt-select"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
            >
              <option value="">All teams</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              className="dt-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="planned">Planned</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="complete">Complete</option>
            </select>

            <label className="dt-check-inline">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
              />
              <span>Show archived</span>
            </label>
          </section>

          <ErrorBanner error={error} onRetry={loadProjects} />

          {loading ? (
            <LoadingState message="Loading projects..." />
          ) : projects.length === 0 ? (
            <EmptyState
              title="No matching projects"
              description={
                teamFilter || statusFilter
                  ? 'Clear the current filters or create a new project.'
                  : 'Create a project for one of your teams to start tracking tasks.'
              }
              actionLabel={
                teamFilter || statusFilter
                  ? 'Clear filters'
                  : isLeadOrAdmin
                    ? 'New project'
                    : undefined
              }
              onAction={
                teamFilter || statusFilter
                  ? () => {
                      setTeamFilter('');
                      setStatusFilter('');
                    }
                  : isLeadOrAdmin
                    ? () => {
                        setEditingProject(null);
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
                      <th>Project</th>
                      <th>Team</th>
                      <th>Status</th>
                      <th>Target date</th>
                      <th className="dt-right">Tasks done</th>
                      {isLeadOrAdmin && <th className="dt-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <Link to={`/projects/${p._id}`} className="dt-row-link">
                            {p.name}
                          </Link>
                          {p.isArchived && <span className="dt-muted"> (Archived)</span>}
                        </td>
                        <td className="dt-secondary">{p.team?.name || '—'}</td>
                        <td>
                          <StatusDotLabel status={p.status} type="project" />
                        </td>
                        <td className="mono-num dt-secondary dt-nowrap">
                          {formatUtcDate(p.targetDate)}
                        </td>
                        <td className="dt-right mono-num dt-nowrap">
                          {p.taskCounts?.done || 0}/{p.taskCounts?.total || 0}
                        </td>
                        {isLeadOrAdmin && (
                          <td className="dt-right dt-nowrap">
                            {!p.isArchived ? (
                              <span className="dt-row-actions">
                                <button
                                  type="button"
                                  className="dt-link-btn"
                                  onClick={() => {
                                    setEditingProject(p);
                                    setModalOpen(true);
                                  }}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="dt-link-btn dt-danger-text"
                                  onClick={() => handleArchive(p._id)}
                                >
                                  Archive
                                </button>
                              </span>
                            ) : (
                              <span className="dt-muted">Read-only</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      <ProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        project={editingProject}
        teams={teams}
        onSaved={loadProjects}
      />
    </AppShell>
  );
}
