import prisma from '../prisma/client';

export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  stock: number;
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
}

export class ProductRepository {
  async findAll() {
    return prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    return prisma.product.findUnique({ where: { id } });
  }

  async create(data: CreateProductInput) {
    return prisma.product.create({ data });
  }

  async update(id: string, data: UpdateProductInput) {
    return prisma.product.update({ where: { id }, data });
  }

  async delete(id: string) {
    return prisma.product.delete({ where: { id } });
  }

  async checkStock(productId: string, quantity: number) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) return { available: false, reason: 'Product not found' };
    if (product.stock < quantity)
      return { available: false, reason: 'Insufficient stock', currentStock: product.stock };
    return { available: true, currentStock: product.stock };
  }

  async reduceStock(productId: string, quantity: number) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new Error('Product not found');
    if (product.stock < quantity) throw new Error('Insufficient stock');

    return prisma.product.update({
      where: { id: productId },
      data: { stock: product.stock - quantity },
    });
  }
}

export const productRepository = new ProductRepository();
