import { pickAllowedFields } from '../utils/pickAllowedFields.js';
import {
  listProjects,
  createProject,
  getProjectById,
  updateProject,
  archiveProject
} from '../services/projectService.js';

export async function list(req, res) {
  const result = await listProjects(req.orgMembership.organization._id, req.query);
  res.status(200).json({ data: result.items, meta: result.meta });
}

export async function create(req, res) {
  const input = pickAllowedFields(req.body, [
    'name',
    'description',
    'team',
    'status',
    'targetDate'
  ]);
  const data = await createProject(
    req.orgMembership.organization._id,
    req.user._id,
    input
  );
  res.status(201).json({ data });
}

export async function getById(req, res) {
  const data = await getProjectById(req.orgMembership.organization._id, req.params.id);
  res.status(200).json({ data });
}

export async function update(req, res) {
  const input = pickAllowedFields(req.body, [
    'name',
    'description',
    'team',
    'status',
    'targetDate'
  ]);
  const data = await updateProject(
    req.orgMembership.organization._id,
    req.params.id,
    req.user._id,
    input
  );
  res.status(200).json({ data });
}

export async function archive(req, res) {
  const data = await archiveProject(
    req.orgMembership.organization._id,
    req.params.id,
    req.user._id
  );
  res.status(200).json({ data });
}
