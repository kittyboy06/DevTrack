import { listActivity } from '../services/activityService.js';

export async function list(req, res) {
  const result = await listActivity(req.orgMembership.organization._id, req.query);
  res.status(200).json({ data: result.items, meta: result.meta });
}
