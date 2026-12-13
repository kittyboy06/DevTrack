import { Team } from '../models/Team.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertOrgMembers } from '../utils/membershipCheck.js';

export async function listTeams(orgId) {
  return Team.find({ organization: orgId })
    .populate('members', '_id name email')
    .sort({ name: 1 })
    .lean();
}

export async function createTeam(orgId, { name, members = [] }) {
  const validMembers = await assertOrgMembers(orgId, members, 'team member');

  const team = await Team.create({
    organization: orgId,
    name,
    members: validMembers
  });

  await team.populate('members', '_id name email');
  return team.toObject();
}

export async function updateTeam(orgId, teamId, input) {
  const team = await Team.findOne({ _id: teamId, organization: orgId });
  if (!team) {
    throw new AppError(404, 'Team not found.');
  }

  if (input.name !== undefined) {
    team.name = input.name;
  }

  if (input.members !== undefined) {
    team.members = await assertOrgMembers(orgId, input.members, 'team member');
  }

  await team.save();
  await team.populate('members', '_id name email');
  return team.toObject();
}
