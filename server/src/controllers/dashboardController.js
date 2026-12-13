import { getDashboardSummary } from '../services/dashboardService.js';

export async function summary(req, res) {
  const data = await getDashboardSummary(req.orgMembership.organization._id, req.query);
  res.status(200).json({ data });
}
