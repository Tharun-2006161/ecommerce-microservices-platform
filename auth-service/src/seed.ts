import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Seeds the auth database with initial users.
 * This script runs after Prisma migrations on container startup.
 *
 * Seeds:
 * - An ADMIN user (admin@ecommerce.com) for RBAC testing
 * - A regular USER (user@ecommerce.com) for standard flow testing
 */
async function seed(): Promise<void> {
  console.log('🌱 Seeding auth database...');

  // Seed ADMIN user
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ecommerce.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@ecommerce.com',
      role: 'ADMIN',
      provider: 'local',
      providerId: 'seeded-admin',
    },
  });
  console.log(`  ✅ Admin user seeded: ${admin.email} (role: ${admin.role})`);

  // Seed regular USER
  const user = await prisma.user.upsert({
    where: { email: 'user@ecommerce.com' },
    update: {},
    create: {
      name: 'Regular User',
      email: 'user@ecommerce.com',
      role: 'USER',
      provider: 'local',
      providerId: 'seeded-user',
    },
  });
  console.log(`  ✅ Regular user seeded: ${user.email} (role: ${user.role})`);

  console.log('🌱 Seeding complete!');
}

seed()
  .catch((error) => {
    console.error('❌ Seed error:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
