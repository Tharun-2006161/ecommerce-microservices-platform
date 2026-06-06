import { Request, Response } from 'express';
import { orderService } from '../services/orderService';
import { logger } from '../utils/logger';

export class OrderController {
  async create(req: Request, res: Response): Promise<void> {
    try {
      const { userId, items } = req.body;
      const correlationId = req.headers['x-request-id'] as string;

      if (!userId || !items || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'userId and items array are required',
        });
        return;
      }

      // Validate each item
      for (const item of items) {
        if (!item.productId || !item.quantity || item.quantity < 1) {
          res.status(400).json({
            error: 'Bad Request',
            message: 'Each item must have productId and quantity (>= 1)',
          });
          return;
        }
      }

      logger.info({ correlationId, userId }, 'Creating order');

      const order = await orderService.createOrder(
        { userId, items },
        correlationId
      );

      res.status(201).json(order);
    } catch (error: any) {
      if (error.message.includes('Insufficient stock')) {
        res.status(400).json({ error: error.message });
        return;
      }
      logger.error({ error: error.message }, 'Order creation failed');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getAll(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.query.userId as string | undefined;
      const orders = await orderService.getOrders(userId);
      res.status(200).json(orders);
    } catch (error: any) {
      logger.error({ error: error.message }, 'Failed to get orders');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const order = await orderService.getOrderById(req.params.id as string);
      res.status(200).json(order);
    } catch (error: any) {
      if (error.message === 'Order not found') {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      logger.error({ error: error.message }, 'Failed to get order');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  async updateStatus(req: Request, res: Response): Promise<void> {
    try {
      const { status } = req.body;
      if (!status) {
        res.status(400).json({
          error: 'Bad Request',
          message: 'status is required',
        });
        return;
      }

      const order = await orderService.updateOrderStatus(req.params.id as string, status);
      res.status(200).json(order);
    } catch (error: any) {
      if (error.message === 'Order not found') {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      logger.error({ error: error.message }, 'Failed to update order status');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

export const orderController = new OrderController();
