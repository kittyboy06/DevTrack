import { pickAllowedFields } from '../utils/pickAllowedFields.js';
import {
  listTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask
} from '../services/taskService.js';

export async function list(req, res) {
  const result = await listTasks(req.orgMembership.organization._id, req.query);
  res.status(200).json({ data: result.items, meta: result.meta });
}

export async function create(req, res) {
  const input = pickAllowedFields(req.body, [
    'project',
    'title',
    'description',
    'assignee',
    'priority',
    'status',
    'dueDate'
  ]);
  const data = await createTask(
    req.orgMembership.organization._id,
    req.user._id,
    input
  );
  res.status(201).json({ data });
}

export async function getById(req, res) {
  const data = await getTaskById(req.orgMembership.organization._id, req.params.id);
  res.status(200).json({ data });
}

export async function update(req, res) {
  const input = pickAllowedFields(req.body, [
    'title',
    'description',
    'assignee',
    'priority',
    'status',
    'dueDate'
  ]);
  const data = await updateTask(
    req.orgMembership.organization._id,
    req.orgMembership,
    req.params.id,
    input
  );
  res.status(200).json({ data });
}

export async function remove(req, res) {
  await deleteTask(req.orgMembership.organization._id, req.user._id, req.params.id);
  res.status(204).send();
}
