import { pickAllowedFields } from '../utils/pickAllowedFields.js';
import { listTeams, createTeam, updateTeam } from '../services/teamService.js';

export async function list(req, res) {
  const data = await listTeams(req.orgMembership.organization._id);
  res.status(200).json({ data });
}

export async function create(req, res) {
  const input = pickAllowedFields(req.body, ['name', 'members']);
  const data = await createTeam(req.orgMembership.organization._id, input);
  res.status(201).json({ data });
}

export async function update(req, res) {
  const input = pickAllowedFields(req.body, ['name', 'members']);
  const data = await updateTeam(
    req.orgMembership.organization._id,
    req.params.teamId,
    input
  );
  res.status(200).json({ data });
}
