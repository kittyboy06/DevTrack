import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireOrgMembershipFromHeader } from '../middleware/orgContext.js';
import * as activityController from '../controllers/activityController.js';

const router = Router();

router.use(authenticate, requireOrgMembershipFromHeader);
router.get('/', asyncHandler(activityController.list));

export default router;
