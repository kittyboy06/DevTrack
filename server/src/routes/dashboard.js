import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authenticate } from '../middleware/authenticate.js';
import { requireOrgMembershipFromHeader } from '../middleware/orgContext.js';
import * as dashboardController from '../controllers/dashboardController.js';

const router = Router();

router.use(authenticate, requireOrgMembershipFromHeader);
router.get('/', asyncHandler(dashboardController.summary));

export default router;
