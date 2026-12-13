import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { useOrg } from './OrgContext.jsx';
import {
  BuildingIcon,
  CheckSquareIcon,
  CloseIcon,
  DashboardIcon,
  FolderIcon,
  LogOutIcon,
  MenuIcon,
  UsersIcon
} from '../components/Icons.jsx';
import { ErrorBanner, Modal } from '../components/FeedbackStates.jsx';

const ROLE_LABELS = {
  admin: 'Admin',
  lead: 'Project lead',
  member: 'Member'
};

function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function AppShell({ title, headerActions, children }) {
  const { user, logout } = useAuth();
  const { organizations, activeOrgId, activeMembership, selectOrg, createOrganization } = useOrg();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [createOrgOpen, setCreateOrgOpen] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgError, setOrgError] = useState(null);
  const [submittingOrg, setSubmittingOrg] = useState(false);

  const handleOrgSelect = (e) => {
    const val = e.target.value;
    if (val === '__create__') {
      setCreateOrgOpen(true);
      return;
    }
    selectOrg(val);
    setMobileNavOpen(false);
  };

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    setOrgError(null);
    setSubmittingOrg(true);
    try {
      await createOrganization(orgName);
      setOrgName('');
      setCreateOrgOpen(false);
    } catch (err) {
      setOrgError(err);
    } finally {
      setSubmittingOrg(false);
    }
  };

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { to: '/projects', label: 'Projects', icon: <FolderIcon /> },
    { to: '/tasks', label: 'Tasks', icon: <CheckSquareIcon /> },
    { to: '/teams', label: 'Teams', icon: <UsersIcon /> },
    { to: '/organization', label: 'Organization', icon: <BuildingIcon /> }
  ];

  const sidebarContent = (
    <div className="dt-sidebar-inner">
      <div>
        <div className="dt-brand-row">
          <div className="dt-brand">
            <span className="dt-brand-mark">DT</span>
            <span>DevTrack</span>
          </div>
          <button
            type="button"
            className="dt-icon-btn dt-mobile-only"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="dt-org-box">
          <label htmlFor="workspace-switcher" className="dt-sr-only">
            Active organization
          </label>
          <select
            id="workspace-switcher"
            className="dt-org-select"
            value={activeOrgId || ''}
            onChange={handleOrgSelect}
            disabled={organizations.length === 0}
          >
            {organizations.length === 0 ? (
              <option value="">No organization</option>
            ) : (
              organizations.map((m) => (
                <option key={m.organization._id} value={m.organization._id}>
                  {m.organization.name}
                </option>
              ))
            )}
            <option value="__create__">+ New organization</option>
          </select>
          <div className="dt-org-subrow">
            <span className="dt-muted">
              {activeMembership ? ROLE_LABELS[activeMembership.role] || activeMembership.role : 'No workspace'}
            </span>
            <button
              type="button"
              className="dt-link-btn"
              onClick={() => setCreateOrgOpen(true)}
            >
              New org
            </button>
          </div>
        </div>

        <nav className="dt-nav" aria-label="Workspace navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `dt-nav-link${isActive ? ' active' : ''}`}
              onClick={() => setMobileNavOpen(false)}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="dt-sidebar-foot">
        <div className="dt-user-row">
          <span className="dt-avatar">{getInitials(user?.name)}</span>
          <div className="dt-user-meta">
            <div className="dt-user-name">{user?.name}</div>
            <div className="dt-user-email">{user?.email}</div>
          </div>
        </div>
        <button type="button" className="dt-nav-link dt-signout-btn" onClick={logout}>
          <LogOutIcon />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="dt-shell">
      <aside className="dt-sidebar">{sidebarContent}</aside>

      {mobileNavOpen && (
        <div className="dt-drawer-backdrop" onClick={() => setMobileNavOpen(false)}>
          <aside className="dt-sidebar dt-sidebar-drawer" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="dt-main-wrap">
        <header className="dt-topbar">
          <div className="dt-topbar-left">
            <button
              type="button"
              className="dt-icon-btn dt-mobile-only"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
            >
              <MenuIcon />
            </button>
            <h1 className="dt-page-title">{title}</h1>
          </div>
          {headerActions && <div className="dt-topbar-actions">{headerActions}</div>}
        </header>

        <main className="dt-content">{children}</main>
      </div>

      <Modal open={createOrgOpen} title="Create organization" onClose={() => setCreateOrgOpen(false)}>
        <form onSubmit={handleCreateOrg} className="dt-form">
          <ErrorBanner error={orgError} />
          <div className="dt-field">
            <label htmlFor="new-org-name">Organization name</label>
            <input
              id="new-org-name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="Northstar Engineering"
            />
          </div>
          <div className="dt-form-actions">
            <button
              type="button"
              className="dt-btn dt-btn-secondary"
              onClick={() => setCreateOrgOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="dt-btn dt-btn-primary" disabled={submittingOrg}>
              {submittingOrg ? 'Creating...' : 'Create organization'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
