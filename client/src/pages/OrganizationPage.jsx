import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '../app/AppShell.jsx';
import { useAuth } from '../app/AuthContext.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { orgApi } from '../api/resources.js';
import { ErrorBanner, LoadingState, Modal } from '../components/FeedbackStates.jsx';
import { formatUtcDate } from '../components/StatusBadge.jsx';
import { NoWorkspaceState } from '../features/NoWorkspaceState.jsx';

export default function OrganizationPage() {
  const { user } = useAuth();
  const { activeOrgId, activeMembership, isAdmin, refreshOrgs } = useOrg();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [addError, setAddError] = useState(null);
  const [adding, setAdding] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!activeOrgId) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await orgApi.listMembers(activeOrgId);
      setMembers(data || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [activeOrgId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddError(null);
    setAdding(true);
    try {
      await orgApi.addMember(activeOrgId, { email, role });
      setEmail('');
      setRole('member');
      setAddOpen(false);
      await loadMembers();
    } catch (err) {
      setAddError(err);
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    setActionError(null);
    try {
      await orgApi.updateMemberRole(activeOrgId, memberId, { role: nextRole });
      await Promise.all([loadMembers(), refreshOrgs()]);
    } catch (err) {
      setActionError(err);
    }
  };

  const handleRemove = async (memberId) => {
    setActionError(null);
    try {
      await orgApi.removeMember(activeOrgId, memberId);
      await Promise.all([loadMembers(), refreshOrgs()]);
    } catch (err) {
      setActionError(err);
    }
  };

  return (
    <AppShell
      title="Organization"
      headerActions={
        activeOrgId && isAdmin ? (
          <button type="button" className="dt-btn dt-btn-primary" onClick={() => setAddOpen(true)}>
            + Add member
          </button>
        ) : null
      }
    >
      {!activeOrgId ? (
        <NoWorkspaceState />
      ) : loading ? (
        <LoadingState message="Loading organization members..." />
      ) : (
        <>
          <ErrorBanner error={error} onRetry={loadMembers} />
          <ErrorBanner error={actionError} />

          <section className="dt-card dt-table-card">
            <div className="dt-card-head">
              <div>
                <h2 className="dt-card-title">{activeMembership?.organization?.name}</h2>
                <span className="dt-muted mono-num">
                  {members.length} member{members.length === 1 ? '' : 's'}
                </span>
              </div>
              {!isAdmin && (
                <span className="dt-muted">Only administrators can manage organization memberships.</span>
              )}
            </div>

            <div className="dt-table-wrap">
              <table className="dt-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    {isAdmin && <th className="dt-right">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => {
                    const isSelf = m.user._id === user?._id;
                    return (
                      <tr key={m._id}>
                        <td>
                          {m.user.name}
                          {isSelf ? ' (you)' : ''}
                        </td>
                        <td className="dt-secondary">{m.user.email}</td>
                        <td>
                          {isAdmin ? (
                            <select
                              aria-label={`Role for ${m.user.name}`}
                              className="dt-inline-select"
                              value={m.role}
                              onChange={(e) => handleRoleChange(m._id, e.target.value)}
                            >
                              <option value="admin">Admin</option>
                              <option value="lead">Project lead</option>
                              <option value="member">Member</option>
                            </select>
                          ) : (
                            <span>{m.role}</span>
                          )}
                        </td>
                        <td className="mono-num dt-muted">{formatUtcDate(m.joinedAt)}</td>
                        {isAdmin && (
                          <td className="dt-right">
                            <button
                              type="button"
                              className="dt-link-btn dt-danger-text"
                              onClick={() => handleRemove(m._id)}
                            >
                              Remove
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <Modal open={addOpen} title="Add member by email" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleAddMember} className="dt-form">
          <ErrorBanner error={addError} />
          <div className="dt-field">
            <label htmlFor="add-member-email">Registered user email</label>
            <input
              id="add-member-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
            />
          </div>
          <div className="dt-field">
            <label htmlFor="add-member-role">Workspace role</label>
            <select
              id="add-member-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="member">Member</option>
              <option value="lead">Project lead</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="dt-form-actions">
            <button
              type="button"
              className="dt-btn dt-btn-secondary"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="dt-btn dt-btn-primary" disabled={adding}>
              {adding ? 'Adding...' : 'Add member'}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
