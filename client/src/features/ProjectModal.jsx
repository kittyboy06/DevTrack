import { useEffect, useState } from 'react';
import { projectApi } from '../api/resources.js';
import { ErrorBanner, Modal } from '../components/FeedbackStates.jsx';
import { formatUtcDate } from '../components/StatusBadge.jsx';

export function ProjectModal({ open, onClose, project, teams, onSaved }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [team, setTeam] = useState('');
  const [status, setStatus] = useState('planned');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    if (project) {
      setName(project.name || '');
      setDescription(project.description || '');
      setTeam(project.team?._id || project.team || '');
      setStatus(project.status || 'planned');
      setTargetDate(project.targetDate ? formatUtcDate(project.targetDate) : '');
    } else {
      setName('');
      setDescription('');
      setTeam(teams[0]?._id || '');
      setStatus('planned');
      setTargetDate('');
    }
  }, [open, project, teams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        description,
        team,
        status,
        targetDate: targetDate || null
      };
      if (project) {
        await projectApi.update(project._id, payload);
      } else {
        await projectApi.create(payload);
      }
      onClose();
      if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title={project ? 'Edit project' : 'New project'} onClose={onClose}>
      {teams.length === 0 ? (
        <p className="dt-secondary" style={{ margin: 0 }}>
          A project requires an owning team. Ask an organization administrator to create a team on
          the Teams page first.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="dt-form">
          <ErrorBanner error={error} />
          <div className="dt-field">
            <label htmlFor="proj-name">Project name</label>
            <input
              id="proj-name"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Core API v3"
            />
          </div>
          <div className="dt-field">
            <label htmlFor="proj-desc">Description</label>
            <textarea
              id="proj-desc"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Scope and milestones for this development effort"
            />
          </div>
          <div className="dt-form-grid">
            <div className="dt-field">
              <label htmlFor="proj-team">Owning team</label>
              <select
                id="proj-team"
                required
                value={team}
                onChange={(e) => setTeam(e.target.value)}
              >
                {teams.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="dt-field">
              <label htmlFor="proj-status">Status</label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="complete">Complete</option>
              </select>
            </div>
          </div>
          <div className="dt-field">
            <label htmlFor="proj-target">Target date (optional)</label>
            <input
              id="proj-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div className="dt-form-actions">
            <button type="button" className="dt-btn dt-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="dt-btn dt-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : project ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
