import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Crear super-admin
  console.log('Creating super admin...');
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@saas-platform.com' },
    update: {},
    create: {
      email: 'admin@saas-platform.com',
      password: await bcrypt.hash('SuperSecure123!', 12),
      firstName: 'Super',
      lastName: 'Admin',
      globalRole: 'SUPER_ADMIN',
      isActive: true,
      emailVerified: true,
    },
  });
  console.log('✅ Super admin created:', superAdmin.email);

  // Crear tenant de ejemplo
  console.log('Creating demo tenant...');
  const tenant = await prisma.tenant.upsert({
    where: { email: 'contacto@demo-taller.com' },
    update: {},
    create: {
      businessName: 'Taller Mecánico Demo',
      legalName: 'Demo Motors S.A. de C.V.',
      taxId: 'DEM123456ABC',
      email: 'contacto@demo-taller.com',
      phone: '+52 55 1234 5678',
      country: 'MX',
      state: 'CDMX',
      city: 'Ciudad de México',
      plan: 'PROFESSIONAL',
      status: 'ACTIVE',
    },
  });
  console.log('✅ Tenant created:', tenant.businessName);

  // Crear usuario admin del taller
  console.log('Creating tenant admin...');
  const tenantAdmin = await prisma.user.upsert({
    where: { email: 'admin@demo-taller.com' },
    update: {},
    create: {
      email: 'admin@demo-taller.com',
      password: await bcrypt.hash('Demo123!', 12),
      firstName: 'Juan',
      lastName: 'Pérez',
      tenantId: tenant.id,
      tenantRole: 'ADMIN',
      isActive: true,
      emailVerified: true,
    },
  });
  console.log('✅ Tenant admin created:', tenantAdmin.email);

  // Crear mecánico de ejemplo
  console.log('Creating mechanic...');
  const mechanic = await prisma.user.upsert({
    where: { email: 'mecanico@demo-taller.com' },
    update: {},
    create: {
      email: 'mecanico@demo-taller.com',
      password: await bcrypt.hash('Demo123!', 12),
      firstName: 'Carlos',
      lastName: 'Martínez',
      tenantId: tenant.id,
      tenantRole: 'MECHANIC',
      defaultCommissionPercentage: 20.00,
      isActive: true,
      emailVerified: true,
    },
  });
  console.log('✅ Mechanic created:', mechanic.email);

  // Crear asesor de servicio
  console.log('Creating service advisor...');
  const advisor = await prisma.user.upsert({
    where: { email: 'asesor@demo-taller.com' },
    update: {},
    create: {
      email: 'asesor@demo-taller.com',
      password: await bcrypt.hash('Demo123!', 12),
      firstName: 'María',
      lastName: 'González',
      tenantId: tenant.id,
      tenantRole: 'SERVICE_ADVISOR',
      defaultCommissionPercentage: 5.00,
      isActive: true,
      emailVerified: true,
    },
  });
  console.log('✅ Service advisor created:', advisor.email);

  // Crear servicios comunes
  console.log('Creating services...');
  const services = [
    {
      code: 'SRV-001',
      name: 'Cambio de aceite',
      category: 'Mantenimiento',
      pricingType: 'FIXED' as const,
      priceFixed: 350.00,
      estimatedHours: 0.5,
    },
    {
      code: 'SRV-002',
      name: 'Alineación y balanceo',
      category: 'Mantenimiento',
      pricingType: 'FIXED' as const,
      priceFixed: 600.00,
      estimatedHours: 1.0,
    },
    {
      code: 'SRV-003',
      name: 'Cambio de frenos',
      category: 'Reparación',
      pricingType: 'FIXED' as const,
      priceFixed: 1200.00,
      estimatedHours: 2.0,
    },
    {
      code: 'SRV-004',
      name: 'Diagnóstico computarizado',
      category: 'Diagnóstico',
      pricingType: 'FIXED' as const,
      priceFixed: 450.00,
      estimatedHours: 1.0,
    },
  ];

  for (const service of services) {
    await prisma.service.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: service.code } },
      update: {},
      create: {
        ...service,
        tenantId: tenant.id,
        isActive: true,
      },
    });
  }
  console.log('✅ Services created:', services.length);

  // Crear reglas de comisión
  console.log('Creating commission rules...');
  await prisma.commissionRule.upsert({
    where: { id: 'rule-mechanic-general' },
    update: {},
    create: {
      id: 'rule-mechanic-general',
      tenantId: tenant.id,
      role: 'MECHANIC',
      percentage: 20.00,
      priority: 1,
    },
  });

  await prisma.commissionRule.upsert({
    where: { id: 'rule-advisor-general' },
    update: {},
    create: {
      id: 'rule-advisor-general',
      tenantId: tenant.id,
      role: 'SERVICE_ADVISOR',
      percentage: 5.00,
      priority: 1,
    },
  });
  console.log('✅ Commission rules created');

  // Crear un cliente de ejemplo
  console.log('Creating demo customer...');
  const customer = await prisma.customer.upsert({
    where: { id: 'demo-customer-001' },
    update: {},
    create: {
      id: 'demo-customer-001',
      tenantId: tenant.id,
      firstName: 'Roberto',
      lastName: 'López',
      email: 'roberto.lopez@email.com',
      phone: '+52 55 1111 2222',
      type: 'VIP',
      tags: ['VIP', 'CLIENTE_FRECUENTE'],
    },
  });
  console.log('✅ Customer created:', customer.firstName, customer.lastName);

  // Crear un vehículo de ejemplo
  console.log('Creating demo vehicle...');
  const vehicle = await prisma.vehicle.upsert({
    where: { id: 'demo-vehicle-001' },
    update: {},
    create: {
      id: 'demo-vehicle-001',
      tenantId: tenant.id,
      customerId: customer.id,
      make: 'Toyota',
      model: 'Camry',
      year: 2020,
      color: 'Gris',
      licensePlate: 'ABC-123-D',
      vin: '1HGBH41JXMN109186',
      currentMileage: 45000,
    },
  });
  console.log('✅ Vehicle created:', vehicle.make, vehicle.model);

  console.log('');
  console.log('🎉 Seed completed successfully!');
  console.log('');
  console.log('📧 Login credentials:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Super Admin:');
  console.log('  Email: admin@saas-platform.com');
  console.log('  Password: SuperSecure123!');
  console.log('');
  console.log('Taller Demo - Admin:');
  console.log('  Email: admin@demo-taller.com');
  console.log('  Password: Demo123!');
  console.log('');
  console.log('Taller Demo - Mecánico:');
  console.log('  Email: mecanico@demo-taller.com');
  console.log('  Password: Demo123!');
  console.log('');
  console.log('Taller Demo - Asesor:');
  console.log('  Email: asesor@demo-taller.com');
  console.log('  Password: Demo123!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
