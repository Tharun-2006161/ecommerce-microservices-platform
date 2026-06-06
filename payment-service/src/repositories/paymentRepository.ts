import prisma from '../prisma/client';

export interface CreatePaymentInput {
  orderId: string;
  amount: number;
  status?: string;
}

export class PaymentRepository {
  async create(data: CreatePaymentInput) {
    return prisma.payment.create({
      data: {
        orderId: data.orderId,
        amount: data.amount,
        status: data.status || 'COMPLETED',
      },
    });
  }

  async findByOrderId(orderId: string) {
    return prisma.payment.findFirst({
      where: { orderId },
    });
  }

  async findAll() {
    return prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const paymentRepository = new PaymentRepository();
