import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireRole } from '../middleware/requireRole.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import * as teamController from '../controllers/teamController.js';

const router = Router({ mergeParams: true });

router.get('/', asyncHandler(teamController.list));
router.post('/', requireRole('admin'), asyncHandler(teamController.create));
router.patch(
  '/:teamId',
  requireRole('admin'),
  validateObjectId('teamId'),
  asyncHandler(teamController.update)
);

export default router;
