import { Router } from 'express';
import { orderController } from '../controllers/orderController';
import { validateInternalKey } from '../middleware/validateInternalKey';

const router = Router();

router.post('/', validateInternalKey, (req, res) =>
  orderController.create(req, res)
);
router.get('/', validateInternalKey, (req, res) =>
  orderController.getAll(req, res)
);
router.get('/:id', validateInternalKey, (req, res) =>
  orderController.getById(req, res)
);
router.put('/:id/status', validateInternalKey, (req, res) =>
  orderController.updateStatus(req, res)
);

export default router;
