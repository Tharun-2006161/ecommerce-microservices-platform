import prisma from '../prisma/client';

export interface CreateOrderInput {
  userId: string;
  items: { productId: string; quantity: number }[];
}

export class OrderRepository {
  async findAll(userId?: string) {
    const where = userId ? { userId } : {};
    return prisma.order.findMany({
      where,
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    return prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });
  }

  async create(data: CreateOrderInput) {
    return prisma.order.create({
      data: {
        userId: data.userId,
        status: 'PENDING',
        items: {
          create: data.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: true },
    });
  }

  async updateStatus(id: string, status: string) {
    return prisma.order.update({
      where: { id },
      data: { status },
      include: { items: true },
    });
  }
}

export const orderRepository = new OrderRepository();
