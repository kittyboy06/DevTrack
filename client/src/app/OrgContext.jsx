import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getStoredOrgId, setStoredOrgId } from '../api/client.js';
import { orgApi } from '../api/resources.js';
import { useAuth } from './AuthContext.jsx';

const OrgContext = createContext(null);

export function OrgProvider({ children }) {
  const { user, memberships, setMemberships } = useAuth();
  const [activeOrgId, setActiveOrgId] = useState(() => getStoredOrgId());

  useEffect(() => {
    if (!user) {
      setActiveOrgId(null);
      setStoredOrgId(null);
      return;
    }

    if (memberships.length === 0) {
      setActiveOrgId(null);
      setStoredOrgId(null);
      return;
    }

    const exists = memberships.some((m) => m.organization._id === activeOrgId);
    if (!exists) {
      const firstId = memberships[0].organization._id;
      setActiveOrgId(firstId);
      setStoredOrgId(firstId);
    }
  }, [user, memberships, activeOrgId]);

  const selectOrg = useCallback((orgId) => {
    setActiveOrgId(orgId);
    setStoredOrgId(orgId);
  }, []);

  const refreshOrgs = useCallback(async () => {
    const { data } = await orgApi.list();
    setMemberships(data || []);
    return data || [];
  }, [setMemberships]);

  const createOrganization = useCallback(
    async (name) => {
      const { data } = await orgApi.create({ name });
      await refreshOrgs();
      selectOrg(data.organization._id);
      return data;
    },
    [refreshOrgs, selectOrg]
  );

  const activeMembership = useMemo(
    () => memberships.find((m) => m.organization._id === activeOrgId) || null,
    [memberships, activeOrgId]
  );

  const activeRole = activeMembership?.role || null;
  const isAdmin = activeRole === 'admin';
  const isLeadOrAdmin = activeRole === 'admin' || activeRole === 'lead';

  return (
    <OrgContext.Provider
      value={{
        organizations: memberships,
        activeOrgId,
        activeMembership,
        activeRole,
        isAdmin,
        isLeadOrAdmin,
        selectOrg,
        refreshOrgs,
        createOrganization
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) {
    throw new Error('useOrg must be used inside OrgProvider');
  }
  return ctx;
}
