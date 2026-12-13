import { useState } from 'react';
import { useOrg } from '../app/OrgContext.jsx';
import { ErrorBanner } from '../components/FeedbackStates.jsx';

export function NoWorkspaceState() {
  const { createOrganization } = useOrg();
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await createOrganization(name);
      setName('');
    } catch (err) {
      setError(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="dt-card dt-onboarding-card">
      <h2 className="dt-card-title">Create your first organization workspace</h2>
      <p className="dt-secondary" style={{ marginTop: 4, marginBottom: 16 }}>
        Create an organization to set up teams, projects, and tasks—or ask an existing organization
        administrator to add your registered email.
      </p>
      <form onSubmit={handleSubmit} className="dt-form" style={{ maxWidth: 420 }}>
        <ErrorBanner error={error} />
        <div className="dt-field">
          <label htmlFor="first-org-name">Organization name</label>
          <input
            id="first-org-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Northstar Engineering"
          />
        </div>
        <div>
          <button type="submit" className="dt-btn dt-btn-primary" disabled={creating}>
            {creating ? 'Creating...' : 'Create workspace'}
          </button>
        </div>
      </form>
    </section>
  );
}
