import { pickAllowedFields } from '../utils/pickAllowedFields.js';
import {
  getOrganizationsForUser,
  createOrganizationWithAdmin,
  listOrganizationMembers,
  addOrganizationMember,
  updateOrganizationMemberRole,
  removeOrganizationMember
} from '../services/organizationService.js';

export async function listOrganizations(req, res) {
  const data = await getOrganizationsForUser(req.user._id);
  res.status(200).json({ data });
}

export async function createOrganization(req, res) {
  const input = pickAllowedFields(req.body, ['name']);
  const data = await createOrganizationWithAdmin(input, req.user._id);
  res.status(201).json({ data });
}

export async function listMembers(req, res) {
  const data = await listOrganizationMembers(req.orgMembership.organization._id);
  res.status(200).json({ data });
}

export async function addMember(req, res) {
  const input = pickAllowedFields(req.body, ['email', 'role']);
  const data = await addOrganizationMember(req.orgMembership.organization._id, input);
  res.status(201).json({ data });
}

export async function updateMemberRole(req, res) {
  const input = pickAllowedFields(req.body, ['role']);
  const data = await updateOrganizationMemberRole(
    req.orgMembership.organization._id,
    req.params.memberId,
    input
  );
  res.status(200).json({ data });
}

export async function deleteMember(req, res) {
  await removeOrganizationMember(req.orgMembership.organization._id, req.params.memberId);
  res.status(204).send();
}
