import { Router } from 'express';
import { productController } from '../controllers/productController';
import { validateInternalKey } from '../middleware/validateInternalKey';

const router = Router();

// Inventory management (internal service-to-service calls)
router.post('/check', validateInternalKey, (req, res) =>
  productController.checkStock(req, res)
);
router.post('/reduce', validateInternalKey, (req, res) =>
  productController.reduceStock(req, res)
);

export default router;
