import axios from 'axios';
import { config } from '../config';
import { orderRepository, CreateOrderInput } from '../repositories/orderRepository';
import { logger } from '../utils/logger';

export class OrderService {
  /**
   * Creates an order after validating and reducing inventory via Product Service.
   * If any item has insufficient stock, the entire order is rejected.
   */
  async createOrder(
    input: CreateOrderInput,
    correlationId?: string
  ) {
    const headers = {
      'X-Internal-Service-Key': config.internalServiceKey,
      'X-Request-ID': correlationId || '',
      'Content-Type': 'application/json',
    };

    // Step 1: Check stock for all items
    logger.info({ correlationId, userId: input.userId }, 'Checking inventory');
    for (const item of input.items) {
      const checkRes = await axios.post(
        `${config.productServiceUrl}/inventory/check`,
        { productId: item.productId, quantity: item.quantity },
        { headers }
      );

      if (!checkRes.data.available) {
        throw new Error(
          `Insufficient stock for product ${item.productId}: ${checkRes.data.reason}`
        );
      }
    }

    // Step 2: Reduce stock for all items
    logger.info({ correlationId }, 'Reducing inventory');
    const reducedItems: { productId: string; quantity: number }[] = [];

    try {
      for (const item of input.items) {
        await axios.post(
          `${config.productServiceUrl}/inventory/reduce`,
          { productId: item.productId, quantity: item.quantity },
          { headers }
        );
        reducedItems.push(item);
      }
    } catch (error: any) {
      // If stock reduction fails mid-way, we should ideally restore.
      // For simplicity, we log the error. Production systems would use sagas.
      logger.error(
        { correlationId, reducedItems, error: error.message },
        'Stock reduction failed mid-transaction'
      );
      throw new Error('Failed to reduce inventory: ' + error.message);
    }

    // Step 3: Create order
    logger.info({ correlationId }, 'Creating order');
    const order = await orderRepository.create(input);
    return order;
  }

  async getOrders(userId?: string) {
    return orderRepository.findAll(userId);
  }

  async getOrderById(id: string) {
    const order = await orderRepository.findById(id);
    if (!order) throw new Error('Order not found');
    return order;
  }

  async updateOrderStatus(id: string, status: string) {
    const order = await orderRepository.findById(id);
    if (!order) throw new Error('Order not found');

    logger.info({ orderId: id, status }, 'Updating order status');
    return orderRepository.updateStatus(id, status);
  }
}

export const orderService = new OrderService();
