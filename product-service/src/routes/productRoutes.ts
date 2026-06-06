import { Router } from 'express';
import { productController } from '../controllers/productController';
import { validateInternalKey } from '../middleware/validateInternalKey';

const router = Router();

// Product CRUD routes (all protected by internal key)
router.get('/', validateInternalKey, (req, res) =>
  productController.getAll(req, res)
);
router.get('/:id', validateInternalKey, (req, res) =>
  productController.getById(req, res)
);
router.post('/', validateInternalKey, (req, res) =>
  productController.create(req, res)
);
router.put('/:id', validateInternalKey, (req, res) =>
  productController.update(req, res)
);
router.delete('/:id', validateInternalKey, (req, res) =>
  productController.delete(req, res)
);

export default router;
