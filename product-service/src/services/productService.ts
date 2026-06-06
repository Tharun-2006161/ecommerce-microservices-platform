import {
  productRepository,
  CreateProductInput,
  UpdateProductInput,
} from '../repositories/productRepository';
import { logger } from '../utils/logger';

export class ProductService {
  async getAllProducts() {
    return productRepository.findAll();
  }

  async getProductById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) {
      throw new Error('Product not found');
    }
    return product;
  }

  async createProduct(data: CreateProductInput) {
    logger.info({ productName: data.name }, 'Creating product');
    return productRepository.create(data);
  }

  async updateProduct(id: string, data: UpdateProductInput) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new Error('Product not found');
    }
    logger.info({ productId: id }, 'Updating product');
    return productRepository.update(id, data);
  }

  async deleteProduct(id: string) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new Error('Product not found');
    }
    logger.info({ productId: id }, 'Deleting product');
    return productRepository.delete(id);
  }

  async checkStock(productId: string, quantity: number) {
    return productRepository.checkStock(productId, quantity);
  }

  async reduceStock(productId: string, quantity: number) {
    logger.info({ productId, quantity }, 'Reducing stock');
    return productRepository.reduceStock(productId, quantity);
  }
}

export const productService = new ProductService();
