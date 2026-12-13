import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireOrgMembershipFromParam } from '../middleware/orgContext.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import * as orgController from '../controllers/organizationController.js';
import teamsRouter from './teams.js';

const router = Router();

router.use(authenticate);

router.get('/', asyncHandler(orgController.listOrganizations));
router.post('/', asyncHandler(orgController.createOrganization));

router.get(
  '/:orgId/members',
  requireOrgMembershipFromParam('orgId'),
  asyncHandler(orgController.listMembers)
);

router.post(
  '/:orgId/members',
  requireOrgMembershipFromParam('orgId'),
  requireRole('admin'),
  asyncHandler(orgController.addMember)
);

router.patch(
  '/:orgId/members/:memberId',
  requireOrgMembershipFromParam('orgId'),
  requireRole('admin'),
  validateObjectId('memberId'),
  asyncHandler(orgController.updateMemberRole)
);

router.delete(
  '/:orgId/members/:memberId',
  requireOrgMembershipFromParam('orgId'),
  requireRole('admin'),
  validateObjectId('memberId'),
  asyncHandler(orgController.deleteMember)
);

router.use('/:orgId/teams', requireOrgMembershipFromParam('orgId'), teamsRouter);

export default router;
