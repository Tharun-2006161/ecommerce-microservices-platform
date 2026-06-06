import { Router } from 'express';
import { authController } from '../controllers/authController';
import { validateInternalKey } from '../middleware/validateInternalKey';

const router = Router();

// Token generation (called via gateway)
router.post('/token', validateInternalKey, (req, res) =>
  authController.generateToken(req, res)
);

// Token validation (called by gateway for auth middleware)
router.post('/validate', validateInternalKey, (req, res) =>
  authController.validateToken(req, res)
);

export default router;
