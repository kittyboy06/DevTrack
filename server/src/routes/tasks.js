import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireOrgMembershipFromHeader } from '../middleware/orgContext.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import * as taskController from '../controllers/taskController.js';

const router = Router();

router.use(authenticate, requireOrgMembershipFromHeader);

router.get('/', asyncHandler(taskController.list));
router.post('/', requireRole('admin', 'lead'), asyncHandler(taskController.create));
router.get('/:id', validateObjectId('id'), asyncHandler(taskController.getById));
router.patch('/:id', validateObjectId('id'), asyncHandler(taskController.update));
router.delete(
  '/:id',
  requireRole('admin', 'lead'),
  validateObjectId('id'),
  asyncHandler(taskController.remove)
);

export default router;
