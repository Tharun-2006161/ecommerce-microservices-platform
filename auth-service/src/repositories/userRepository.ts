import prisma from '../prisma/client';

export interface CreateUserInput {
  name: string;
  email: string;
  provider: string;
  providerId: string;
  role?: string;
}

export class UserRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  }

  async create(data: CreateUserInput) {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        provider: data.provider,
        providerId: data.providerId,
        role: data.role || 'USER',
      },
    });
  }

  async findAll() {
    return prisma.user.findMany();
  }
}

export const userRepository = new UserRepository();
