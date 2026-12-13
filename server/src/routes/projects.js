import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireOrgMembershipFromHeader } from '../middleware/orgContext.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import * as projectController from '../controllers/projectController.js';

const router = Router();

router.use(authenticate, requireOrgMembershipFromHeader);

router.get('/', asyncHandler(projectController.list));
router.post('/', requireRole('admin', 'lead'), asyncHandler(projectController.create));
router.get('/:id', validateObjectId('id'), asyncHandler(projectController.getById));
router.patch(
  '/:id',
  requireRole('admin', 'lead'),
  validateObjectId('id'),
  asyncHandler(projectController.update)
);
router.delete(
  '/:id',
  requireRole('admin', 'lead'),
  validateObjectId('id'),
  asyncHandler(projectController.archive)
);

export default router;
