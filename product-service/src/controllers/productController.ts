import { Request, Response } from 'express';
import { productService } from '../services/productService';
import { logger } from '../utils/logger';

export class ProductController {
  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const products = await productService.getAllProducts();
      res.status(200).json(products);
    } catch (error: any) {
      logger.error({ error: error.message }, 'Failed to get products');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const product = await productService.getProductById(req.params.id as string);
      res.status(200).json(product);
    } catch (error: any) {
      if (error.message === 'Product not found') {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      logger.error({ error: error.message }, 'Failed to get product');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async create(req: Request, res: Response): Promise<void> {
    try {
      const { name, description, price, stock } = req.body;
      const correlationId = req.headers['x-request-id'] as string;

      if (!name || price === undefined || stock === undefined) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'name, price, and stock are required',
        });
        return;
      }

      logger.info({ correlationId, name }, 'Creating product');
      const product = await productService.createProduct({
        name,
        description,
        price: parseFloat(price),
        stock: parseInt(stock, 10),
      });

      res.status(201).json(product);
    } catch (error: any) {
      logger.error({ error: error.message }, 'Failed to create product');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const product = await productService.updateProduct(req.params.id as string, req.body);
      res.status(200).json(product);
    } catch (error: any) {
      if (error.message === 'Product not found') {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      logger.error({ error: error.message }, 'Failed to update product');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      await productService.deleteProduct(req.params.id as string);
      res.status(204).send();
    } catch (error: any) {
      if (error.message === 'Product not found') {
        res.status(404).json({ error: 'Product not found' });
        return;
      }
      logger.error({ error: error.message }, 'Failed to delete product');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async checkStock(req: Request, res: Response): Promise<void> {
    try {
      const { productId, quantity } = req.body;
      if (!productId || quantity === undefined) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'productId and quantity are required',
        });
        return;
      }
      const result = await productService.checkStock(productId, quantity);
      res.status(200).json(result);
    } catch (error: any) {
      logger.error({ error: error.message }, 'Stock check failed');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async reduceStock(req: Request, res: Response): Promise<void> {
    try {
      const { productId, quantity } = req.body;
      if (!productId || quantity === undefined) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'productId and quantity are required',
        });
        return;
      }
      const product = await productService.reduceStock(productId, quantity);
      res.status(200).json(product);
    } catch (error: any) {
      if (error.message === 'Product not found' || error.message === 'Insufficient stock') {
        res.status(400).json({ error: error.message });
        return;
      }
      logger.error({ error: error.message }, 'Stock reduction failed');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

export const productController = new ProductController();
