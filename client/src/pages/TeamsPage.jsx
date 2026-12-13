import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '../app/AppShell.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { orgApi, teamApi } from '../api/resources.js';
import { EmptyState, ErrorBanner, LoadingState, Modal } from '../components/FeedbackStates.jsx';
import { NoWorkspaceState } from '../features/NoWorkspaceState.jsx';

export default function TeamsPage() {
  const { activeOrgId, isAdmin } = useOrg();
  const [teams, setTeams] = useState([]);
  const [orgMembers, setOrgMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [name, setName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadTeams = useCallback(async () => {
    if (!activeOrgId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [teamsRes, membersRes] = await Promise.all([
        teamApi.list(activeOrgId),
        orgApi.listMembers(activeOrgId)
      ]);
      setTeams(teamsRes.data || []);
      setOrgMembers(membersRes.data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  const openCreateModal = () => {
    setEditingTeam(null);
    setName('');
    setSelectedMemberIds([]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (team) => {
    setEditingTeam(team);
    setName(team.name);
    setSelectedMemberIds((team.members || []).map((m) => m._id));
    setFormError(null);
    setModalOpen(true);
  };

  const toggleMember = (userId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (editingTeam) {
        await teamApi.update(activeOrgId, editingTeam._id, {
          name,
          members: selectedMemberIds
        });
      } else {
        await teamApi.create(activeOrgId, {
          name,
          members: selectedMemberIds
        });
      }
      setModalOpen(false);
      await loadTeams();
    } catch (err) {
      setFormError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Teams"
      headerActions={
        activeOrgId && isAdmin ? (
          <button type="button" className="dt-btn dt-btn-primary" onClick={openCreateModal}>
            + New team
          </button>
        ) : null
      }
    >
      {!activeOrgId ? (
        <NoWorkspaceState />
      ) : loading ? (
        <LoadingState message="Loading teams..." />
      ) : (
        <>
          <ErrorBanner error={error} onRetry={loadTeams} />
          {!error && teams.length === 0 ? (
            <EmptyState
              title="No teams yet"
              description={
                isAdmin
                  ? 'Create a team so project leads can assign project ownership.'
                  : 'Ask an organization administrator to create the first team.'
              }
              actionLabel={isAdmin ? 'Create first team' : undefined}
              onAction={isAdmin ? openCreateModal : undefined}
            />
          ) : (
            <div className="dt-team-grid">
              {teams.map((team) => (
                <section key={team._id} className="dt-card">
                  <div className="dt-card-head">
                    <div>
                      <h2 className="dt-card-title">{team.name}</h2>
                      <span className="dt-muted mono-num">
                        {team.members?.length || 0} member{team.members?.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        className="dt-btn dt-btn-secondary"
                        onClick={() => openEditModal(team)}
                      >
                        Manage
                      </button>
                    )}
                  </div>
                  <div className="dt-list">
                    {(team.members || []).length === 0 ? (
                      <p className="dt-muted" style={{ margin: 0 }}>
                        No members assigned yet.
                      </p>
                    ) : (
                      team.members.map((member) => (
                        <div key={member._id} className="dt-list-item">
                          <div className="dt-item-row">
                            <span className="dt-item-title">{member.name}</span>
                            <span className="dt-muted">{member.email}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <Modal
        open={modalOpen}
        title={editingTeam ? 'Edit team' : 'Create team'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="dt-form">
          <ErrorBanner error={formError} />
          <div className="dt-field">
            <label htmlFor="team-name">Team name</label>
            <input
              id="team-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Platform Core"
            />
          </div>
          <div className="dt-field">
            <span className="dt-field-label">Members</span>
            <div className="dt-check-list">
              {orgMembers.map((m) => (
                <label key={m.user._id} className="dt-check-row">
                  <input
                    type="checkbox"
                    checked={selectedMemberIds.includes(m.user._id)}
                    onChange={() => toggleMember(m.user._id)}
                  />
                  <span>{m.user.name}</span>
                  <span className="dt-muted">({m.role})</span>
                </label>
              ))}
            </div>
          </div>
          <div className="dt-form-actions">
            <button
              type="button"
              className="dt-btn dt-btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="dt-btn dt-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingTeam ? 'Save team' : 'Create team'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
