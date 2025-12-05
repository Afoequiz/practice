# Modelo de Datos - SaaS Talleres Mecánicos

## 1. Diagrama Entidad-Relación Conceptual

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          PLATFORM LEVEL                                  │
│  ┌────────────┐                                                          │
│  │   Tenant   │──────────────┐                                           │
│  │ (Taller)   │              │                                           │
│  └─────┬──────┘              │                                           │
│        │                     │                                           │
│        │ 1:N                 │                                           │
│        │                     │                                           │
└────────┼─────────────────────┼───────────────────────────────────────────┘
         │                     │
┌────────┼─────────────────────┼───────────────────────────────────────────┐
│        │  TENANT LEVEL       │                                           │
│        │                     │                                           │
│  ┌─────▼──────┐        ┌─────▼──────┐                                   │
│  │   Branch   │        │    User    │                                   │
│  │ (Sucursal) │◄───────┤            │                                   │
│  └─────┬──────┘   N:1  └─────┬──────┘                                   │
│        │                      │                                          │
│        │                      │ 1:N                                      │
│        │                ┌─────▼──────────┐                               │
│        │                │ CommissionRule │                               │
│        │                └────────────────┘                               │
│        │                      │                                          │
│        │                      │ 1:N                                      │
│  ┌─────▼──────┐         ┌─────▼────────────┐                            │
│  │ Appointment│         │ CommissionRecord │                            │
│  └─────┬──────┘         └──────────────────┘                            │
│        │                      ▲                                          │
│        │                      │                                          │
│  ┌─────▼──────┐               │                                          │
│  │  Customer  │               │                                          │
│  └─────┬──────┘               │                                          │
│        │ 1:N                  │                                          │
│        │                      │                                          │
│  ┌─────▼──────┐               │                                          │
│  │  Vehicle   │               │                                          │
│  └─────┬──────┘               │                                          │
│        │ 1:N                  │                                          │
│        │                      │                                          │
│  ┌─────▼────────┐             │                                          │
│  │  WorkOrder   │─────────────┘                                          │
│  │     (OT)     │                                                        │
│  └─────┬────────┘                                                        │
│        │                                                                 │
│        ├─────────────┬────────────────┐                                  │
│        │ 1:N         │ 1:N            │ 1:N                              │
│        │             │                │                                  │
│  ┌─────▼─────┐ ┌─────▼────┐    ┌──────▼──────┐                          │
│  │ WO Labor  │ │ WO Part  │    │   Payment   │                          │
│  │   Line    │ │   Line   │    └─────────────┘                          │
│  └─────┬─────┘ └─────┬────┘                                              │
│        │             │                                                   │
│        │ N:1         │ N:1                                               │
│        │             │                                                   │
│  ┌─────▼─────┐ ┌─────▼────┐                                              │
│  │  Service  │ │ Product  │                                              │
│  │ (Catalog) │ │(Inventory│                                              │
│  └───────────┘ └─────┬────┘                                              │
│                      │                                                   │
│                      │ N:1                                               │
│                      │                                                   │
│                ┌─────▼────┐                                              │
│                │ Supplier │                                              │
│                └──────────┘                                              │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Esquema Completo de Prisma

### 2.1 Schema Base (schema.prisma)

```prisma
// This is your Prisma schema file

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================================================
// PLATFORM LEVEL - Gestión de Tenants
// ============================================================================

model Tenant {
  id        String   @id @default(cuid())

  // Información del negocio
  businessName      String                // Nombre comercial
  legalName         String?               // Razón social
  taxId             String   @unique      // RFC / Tax ID
  email             String   @unique
  phone             String?

  // Ubicación
  country           String   @default("MX")
  state             String?
  city              String?
  address           String?
  postalCode        String?

  // Branding
  logo              String?               // URL del logo
  primaryColor      String   @default("#1E40AF")
  secondaryColor    String   @default("#3B82F6")

  // Configuración regional
  currency          String   @default("MXN")
  taxRate           Decimal  @default(16.00) @db.Decimal(5, 2)  // IVA en México
  timezone          String   @default("America/Mexico_City")
  locale            String   @default("es-MX")

  // Configuración de negocio
  usesCFDI          Boolean  @default(false)  // Facturación electrónica (México)

  // Plan y límites
  plan              TenantPlan @default(BASIC)
  maxUsers          Int      @default(5)
  maxBranches       Int      @default(1)
  maxMonthlyOrders  Int      @default(100)

  // Estado
  status            TenantStatus @default(ACTIVE)

  // Fechas
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  suspendedAt       DateTime?
  deletedAt         DateTime?  // Soft delete

  // Relaciones
  users             User[]
  branches          Branch[]
  customers         Customer[]
  vehicles          Vehicle[]
  services          Service[]
  products          Product[]
  suppliers         Supplier[]
  workOrders        WorkOrder[]
  appointments      Appointment[]
  commissionRules   CommissionRule[]
  commissionRecords CommissionRecord[]
  payments          Payment[]
  auditLogs         AuditLog[]

  @@index([status])
  @@index([createdAt])
}

enum TenantPlan {
  BASIC       // Hasta 5 usuarios, 1 sucursal, 100 OT/mes
  PROFESSIONAL // Hasta 20 usuarios, 3 sucursales, 500 OT/mes
  ENTERPRISE  // Ilimitado
}

enum TenantStatus {
  ACTIVE
  SUSPENDED   // Por falta de pago o violación de términos
  TRIAL       // Periodo de prueba
  DELETED     // Soft deleted
}

// ============================================================================
// USERS & AUTHENTICATION
// ============================================================================

model User {
  id        String   @id @default(cuid())

  // Información básica
  email     String   @unique
  password  String                        // bcrypt hashed
  firstName String
  lastName  String
  phone     String?
  avatar    String?

  // Rol global (solo para super-admin)
  globalRole GlobalRole?

  // Multi-tenancy
  tenantId  String?
  tenant    Tenant?  @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Rol dentro del tenant
  tenantRole TenantRole?

  // Sucursal (opcional)
  branchId  String?
  branch    Branch?  @relation(fields: [branchId], references: [id], onDelete: SetNull)

  // Configuración de comisiones
  defaultCommissionPercentage Decimal? @db.Decimal(5, 2)

  // Estado
  isActive  Boolean  @default(true)
  emailVerified Boolean @default(false)

  // Fechas
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  lastLoginAt DateTime?

  // Relaciones
  refreshTokens    RefreshToken[]
  workOrdersCreated WorkOrder[] @relation("CreatedByUser")
  workOrdersAssigned WorkOrderLaborLine[]
  commissionRules  CommissionRule[]
  commissionRecords CommissionRecord[]
  appointments     Appointment[]
  auditLogs        AuditLog[]

  @@index([tenantId, tenantRole])
  @@index([email])
}

enum GlobalRole {
  SUPER_ADMIN
}

enum TenantRole {
  OWNER           // Dueño del taller
  ADMIN           // Administrador
  BRANCH_MANAGER  // Gerente de sucursal
  SERVICE_ADVISOR // Asesor de servicio
  MECHANIC        // Mecánico
  CASHIER         // Cajero
  VIEWER          // Solo lectura
}

model RefreshToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@index([userId])
}

// ============================================================================
// BRANCHES (Sucursales)
// ============================================================================

model Branch {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  name      String
  phone     String?
  email     String?

  address   String?
  city      String?
  state     String?
  postalCode String?

  isActive  Boolean  @default(true)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  users         User[]
  workOrders    WorkOrder[]
  appointments  Appointment[]

  @@index([tenantId])
}

// ============================================================================
// CUSTOMERS & VEHICLES
// ============================================================================

model Customer {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Información personal
  firstName String
  lastName  String
  email     String?
  phone     String
  phoneAlt  String?

  // Datos fiscales
  taxId     String?               // RFC
  fiscalAddress String?

  // Clasificación
  type      CustomerType @default(REGULAR)
  tags      String[]              // ["VIP", "MOROSO", etc.]

  // Notas
  notes     String?               // Notas internas

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  vehicles      Vehicle[]
  workOrders    WorkOrder[]
  appointments  Appointment[]

  @@index([tenantId])
  @@index([tenantId, phone])
  @@index([tenantId, email])
}

enum CustomerType {
  REGULAR
  VIP
  CORPORATE
}

model Vehicle {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  customerId String
  customer   Customer @relation(fields: [customerId], references: [id], onDelete: Cascade)

  // Identificación del vehículo
  make      String                // Marca (Ej: Toyota, Ford)
  model     String                // Modelo (Ej: Corolla, F-150)
  year      Int
  color     String?
  licensePlate String?
  vin       String?               // Vehicle Identification Number

  // Motor y características
  engineType String?              // Gasolina, Diesel, Híbrido, Eléctrico
  transmission String?            // Manual, Automática

  // Estado
  currentMileage Int?             // Kilometraje actual

  // Notas
  notes     String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  workOrders    WorkOrder[]
  appointments  Appointment[]

  @@index([tenantId])
  @@index([customerId])
  @@index([licensePlate])
}

// ============================================================================
// SERVICES CATALOG (Mano de Obra)
// ============================================================================

model Service {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Información del servicio
  code      String                // Código interno (ej: "SRV-001")
  name      String                // "Cambio de aceite", "Alineación"
  description String?
  category  String?               // "Mantenimiento", "Reparación", "Diagnóstico"

  // Pricing
  pricingType ServicePricingType @default(FIXED)
  priceFixed  Decimal? @db.Decimal(10, 2)  // Precio fijo
  pricePerHour Decimal? @db.Decimal(10, 2) // Precio por hora

  // Tiempo estimado
  estimatedHours Decimal? @db.Decimal(5, 2)

  // Estado
  isActive  Boolean  @default(true)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  workOrderLines WorkOrderLaborLine[]
  commissionRules CommissionRule[]

  @@unique([tenantId, code])
  @@index([tenantId, isActive])
}

enum ServicePricingType {
  FIXED       // Precio fijo por servicio
  HOURLY      // Precio por hora de trabajo
}

// ============================================================================
// INVENTORY - PRODUCTS & SUPPLIERS
// ============================================================================

model Supplier {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  name      String
  contactName String?
  email     String?
  phone     String?

  address   String?
  city      String?

  notes     String?

  isActive  Boolean  @default(true)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  products  Product[]

  @@index([tenantId])
}

model Product {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Identificación
  code      String                // Código interno
  barcode   String?               // Código de barras
  supplierCode String?            // Código del proveedor

  name      String
  description String?
  category  String?               // "Filtros", "Aceites", "Frenos", etc.

  // Proveedor
  supplierId String?
  supplier   Supplier? @relation(fields: [supplierId], references: [id], onDelete: SetNull)

  // Pricing
  cost      Decimal  @db.Decimal(10, 2)  // Costo de compra
  price     Decimal  @db.Decimal(10, 2)  // Precio de venta

  // Inventario
  stock     Int      @default(0)
  minStock  Int      @default(0)          // Stock mínimo para alertas
  unit      String   @default("PZA")      // Unidad de medida

  // Estado
  isActive  Boolean  @default(true)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  workOrderLines WorkOrderPartLine[]

  @@unique([tenantId, code])
  @@index([tenantId, isActive])
  @@index([tenantId, stock])
}

// ============================================================================
// WORK ORDERS (Órdenes de Trabajo) - CORE DEL SISTEMA
// ============================================================================

model WorkOrder {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Número de orden (auto-incrementado por tenant)
  orderNumber String              // "OT-2024-0001"

  // Sucursal
  branchId  String?
  branch    Branch?  @relation(fields: [branchId], references: [id], onDelete: SetNull)

  // Cliente y vehículo
  customerId String
  customer   Customer @relation(fields: [customerId], references: [id])

  vehicleId  String
  vehicle    Vehicle  @relation(fields: [vehicleId], references: [id])

  // Kilometraje
  mileageIn  Int?                 // Kilometraje a la entrada
  mileageOut Int?                 // Kilometraje a la salida

  // Fechas
  receivedAt DateTime @default(now())
  estimatedDeliveryAt DateTime?
  completedAt DateTime?
  deliveredAt DateTime?

  // Estado
  status    WorkOrderStatus @default(RECEIVED)

  // Usuario que creó la orden
  createdById String
  createdBy   User   @relation("CreatedByUser", fields: [createdById], references: [id])

  // Descripción del problema / servicio solicitado
  description String?
  diagnosisNotes String?          // Notas de diagnóstico
  internalNotes  String?          // Notas internas (no visibles para cliente)
  customerNotes  String?          // Notas visibles para el cliente

  // Archivos adjuntos
  attachments Json?               // Array de URLs de fotos/videos/PDFs

  // Totales (calculados)
  laborSubtotal    Decimal @default(0) @db.Decimal(10, 2)
  partsSubtotal    Decimal @default(0) @db.Decimal(10, 2)
  subtotal         Decimal @default(0) @db.Decimal(10, 2)
  tax              Decimal @default(0) @db.Decimal(10, 2)
  discount         Decimal @default(0) @db.Decimal(10, 2)
  total            Decimal @default(0) @db.Decimal(10, 2)

  // Balance
  amountPaid       Decimal @default(0) @db.Decimal(10, 2)
  balance          Decimal @default(0) @db.Decimal(10, 2)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  laborLines       WorkOrderLaborLine[]
  partLines        WorkOrderPartLine[]
  payments         Payment[]
  commissionRecords CommissionRecord[]

  @@unique([tenantId, orderNumber])
  @@index([tenantId, status])
  @@index([tenantId, createdAt])
  @@index([customerId])
  @@index([vehicleId])
}

enum WorkOrderStatus {
  RECEIVED                // Recibido
  IN_DIAGNOSIS            // En diagnóstico
  AWAITING_AUTHORIZATION  // Esperando autorización del cliente
  AUTHORIZED              // Autorizado
  IN_PROGRESS             // En reparación
  AWAITING_PARTS          // Esperando refacciones
  COMPLETED               // Terminado (listo para entrega)
  DELIVERED               // Entregado al cliente
  CANCELLED               // Cancelado
}

// Líneas de mano de obra en la OT
model WorkOrderLaborLine {
  id        String   @id @default(cuid())

  workOrderId String
  workOrder   WorkOrder @relation(fields: [workOrderId], references: [id], onDelete: Cascade)

  // Servicio
  serviceId   String
  service     Service  @relation(fields: [serviceId], references: [id])

  description String?             // Descripción adicional del servicio

  // Mecánico(s) asignado(s)
  assignedToId String?
  assignedTo   User?   @relation(fields: [assignedToId], references: [id], onDelete: SetNull)

  // Pricing
  quantity    Decimal  @default(1) @db.Decimal(10, 2)  // Horas o cantidad
  unitPrice   Decimal  @db.Decimal(10, 2)               // Precio por hora o fijo
  subtotal    Decimal  @db.Decimal(10, 2)               // quantity * unitPrice

  // Tiempo real trabajado (opcional)
  actualHours Decimal? @db.Decimal(5, 2)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relaciones
  commissionRecords CommissionRecord[]

  @@index([workOrderId])
  @@index([serviceId])
  @@index([assignedToId])
}

// Líneas de refacciones/productos en la OT
model WorkOrderPartLine {
  id        String   @id @default(cuid())

  workOrderId String
  workOrder   WorkOrder @relation(fields: [workOrderId], references: [id], onDelete: Cascade)

  // Producto
  productId   String
  product     Product  @relation(fields: [productId], references: [id])

  description String?             // Descripción adicional

  // Pricing
  quantity    Decimal  @db.Decimal(10, 2)
  unitPrice   Decimal  @db.Decimal(10, 2)  // Precio de venta unitario
  cost        Decimal  @db.Decimal(10, 2)  // Costo unitario (para cálculo de utilidad)
  subtotal    Decimal  @db.Decimal(10, 2)  // quantity * unitPrice

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([workOrderId])
  @@index([productId])
}

// ============================================================================
// APPOINTMENTS (Citas)
// ============================================================================

model Appointment {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  branchId  String?
  branch    Branch?  @relation(fields: [branchId], references: [id], onDelete: SetNull)

  // Cliente y vehículo
  customerId String
  customer   Customer @relation(fields: [customerId], references: [id])

  vehicleId  String?
  vehicle    Vehicle? @relation(fields: [vehicleId], references: [id])

  // Fecha y hora
  scheduledAt DateTime
  duration    Int      @default(60)  // Duración en minutos

  // Tipo de servicio solicitado
  serviceType String?               // Descripción libre

  // Asignado a
  assignedToId String?
  assignedTo   User?   @relation(fields: [assignedToId], references: [id], onDelete: SetNull)

  // Estado
  status    AppointmentStatus @default(PENDING)

  // Notas
  notes     String?

  // Relación con OT (cuando se confirma y se crea la OT)
  workOrderId String?  @unique

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId, scheduledAt])
  @@index([customerId])
  @@index([assignedToId])
}

enum AppointmentStatus {
  PENDING
  CONFIRMED
  IN_PROGRESS
  COMPLETED
  CANCELLED
  NO_SHOW
}

// ============================================================================
// COMMISSION SYSTEM (Sistema de Comisiones)
// ============================================================================

model CommissionRule {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Scope de la regla (del más específico al más general)
  // 1. Usuario específico + servicio específico
  // 2. Usuario específico (todos los servicios)
  // 3. Rol + servicio específico
  // 4. Rol (todos los servicios)

  userId    String?
  user      User?    @relation(fields: [userId], references: [id], onDelete: Cascade)

  role      TenantRole?

  serviceId String?
  service   Service? @relation(fields: [serviceId], references: [id], onDelete: Cascade)

  // Porcentaje de comisión (0.00 - 100.00)
  percentage Decimal  @db.Decimal(5, 2)

  // Vigencia
  validFrom  DateTime @default(now())
  validTo    DateTime?

  // Estado
  isActive   Boolean  @default(true)

  // Prioridad (mayor número = mayor prioridad)
  priority   Int      @default(0)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId, userId])
  @@index([tenantId, role])
  @@index([tenantId, serviceId])
}

model CommissionRecord {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Usuario que recibe la comisión
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  // Orden de trabajo
  workOrderId String
  workOrder   WorkOrder @relation(fields: [workOrderId], references: [id], onDelete: Cascade)

  // Línea de mano de obra específica (opcional)
  workOrderLaborLineId String?
  workOrderLaborLine   WorkOrderLaborLine? @relation(fields: [workOrderLaborLineId], references: [id], onDelete: Cascade)

  // Montos
  laborAmount       Decimal  @db.Decimal(10, 2)  // Monto base de mano de obra
  percentageApplied Decimal  @db.Decimal(5, 2)   // % aplicado
  commissionAmount  Decimal  @db.Decimal(10, 2)  // Comisión calculada

  // Estado
  status       CommissionStatus @default(PENDING)

  // Auditoría
  generatedAt  DateTime @default(now())
  approvedAt   DateTime?
  approvedById String?
  paidAt       DateTime?

  // Notas
  notes        String?

  @@index([tenantId, userId, status])
  @@index([tenantId, userId, generatedAt])
  @@index([workOrderId])
}

enum CommissionStatus {
  PENDING    // Generada, esperando aprobación
  APPROVED   // Aprobada por admin
  PAID       // Pagada
  CANCELLED  // Cancelada
}

// ============================================================================
// PAYMENTS & BILLING
// ============================================================================

model Payment {
  id        String   @id @default(cuid())
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  // Orden de trabajo
  workOrderId String
  workOrder   WorkOrder @relation(fields: [workOrderId], references: [id], onDelete: Cascade)

  // Monto
  amount    Decimal  @db.Decimal(10, 2)

  // Método de pago
  method    PaymentMethod

  // Referencia (número de transacción, cheque, etc.)
  reference String?

  // Fecha de pago
  paidAt    DateTime @default(now())

  // Notas
  notes     String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId, paidAt])
  @@index([workOrderId])
}

enum PaymentMethod {
  CASH            // Efectivo
  CARD            // Tarjeta
  TRANSFER        // Transferencia
  CHECK           // Cheque
  OTHER           // Otro
}

// ============================================================================
// AUDIT LOG
// ============================================================================

model AuditLog {
  id        String   @id @default(cuid())
  tenantId  String?
  tenant    Tenant?  @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  action    String               // CREATE, UPDATE, DELETE
  resource  String               // work_order, customer, product, etc.
  resourceId String

  // Cambios realizados (diff)
  changes   Json?

  // Request info
  ipAddress String?
  userAgent String?

  createdAt DateTime @default(now())

  @@index([tenantId, createdAt])
  @@index([userId, createdAt])
  @@index([resource, resourceId])
}
```

---

## 3. Estrategias de Migración

### 3.1 Desarrollo Local

```bash
# Crear una migración
npx prisma migrate dev --name init

# Aplicar migraciones
npx prisma migrate deploy

# Generar cliente
npx prisma generate

# Seed inicial
npx prisma db seed
```

### 3.2 Producción

```typescript
// Estrategia de migración sin downtime

// 1. Blue-Green Deployment
// - Clonar DB actual
// - Aplicar migraciones en clon
// - Probar
// - Cambiar conexión a nueva DB

// 2. Migraciones compatibles hacia adelante
// - Solo ADD columns (nunca DROP inmediatamente)
// - Usar columnas opcionales (nullable)
// - Migrar datos en background jobs
// - Eliminar columnas viejas en release siguiente

// Ejemplo: Renombrar columna
// Release 1: Agregar nueva columna + copiar datos
ALTER TABLE users ADD COLUMN new_email VARCHAR(255);
UPDATE users SET new_email = email;

// Release 2 (después de validar): Eliminar columna vieja
ALTER TABLE users DROP COLUMN email;
```

### 3.3 Seed Data

```typescript
// prisma/seed.ts

import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Crear super-admin
  const superAdmin = await prisma.user.create({
    data: {
      email: 'admin@saas-platform.com',
      password: await bcrypt.hash('SuperSecure123!', 12),
      firstName: 'Super',
      lastName: 'Admin',
      globalRole: 'SUPER_ADMIN',
      isActive: true,
      emailVerified: true,
    },
  });

  // Crear tenant de ejemplo
  const tenant = await prisma.tenant.create({
    data: {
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

  // Crear usuario admin del taller
  const tenantAdmin = await prisma.user.create({
    data: {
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

  // Crear mecánico de ejemplo
  const mechanic = await prisma.user.create({
    data: {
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

  // Servicios comunes
  const services = await prisma.service.createMany({
    data: [
      {
        tenantId: tenant.id,
        code: 'SRV-001',
        name: 'Cambio de aceite',
        category: 'Mantenimiento',
        pricingType: 'FIXED',
        priceFixed: 350.00,
        estimatedHours: 0.5,
      },
      {
        tenantId: tenant.id,
        code: 'SRV-002',
        name: 'Alineación y balanceo',
        category: 'Mantenimiento',
        pricingType: 'FIXED',
        priceFixed: 600.00,
        estimatedHours: 1.0,
      },
      {
        tenantId: tenant.id,
        code: 'SRV-003',
        name: 'Cambio de frenos',
        category: 'Reparación',
        pricingType: 'FIXED',
        priceFixed: 1200.00,
        estimatedHours: 2.0,
      },
      {
        tenantId: tenant.id,
        code: 'SRV-004',
        name: 'Diagnóstico computarizado',
        category: 'Diagnóstico',
        pricingType: 'FIXED',
        priceFixed: 450.00,
        estimatedHours: 1.0,
      },
      {
        tenantId: tenant.id,
        code: 'SRV-005',
        name: 'Reparación general',
        category: 'Reparación',
        pricingType: 'HOURLY',
        pricePerHour: 400.00,
      },
    ],
  });

  // Reglas de comisión
  await prisma.commissionRule.createMany({
    data: [
      {
        tenantId: tenant.id,
        role: 'MECHANIC',
        percentage: 20.00,
        priority: 1,
      },
      {
        tenantId: tenant.id,
        role: 'SERVICE_ADVISOR',
        percentage: 5.00,
        priority: 1,
      },
    ],
  });

  console.log('✅ Seed completed');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## 4. Queries Comunes

### 4.1 Órdenes de Trabajo con Totales

```typescript
// Obtener OT con todos los detalles
const workOrder = await prisma.workOrder.findUnique({
  where: { id: workOrderId },
  include: {
    customer: true,
    vehicle: true,
    laborLines: {
      include: {
        service: true,
        assignedTo: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    },
    partLines: {
      include: {
        product: true,
      },
    },
    payments: true,
  },
});
```

### 4.2 Comisiones de un Usuario por Periodo

```typescript
const commissions = await prisma.commissionRecord.findMany({
  where: {
    userId: userId,
    generatedAt: {
      gte: startDate,
      lte: endDate,
    },
    status: {
      in: ['PENDING', 'APPROVED', 'PAID'],
    },
  },
  include: {
    workOrder: {
      include: {
        customer: true,
        vehicle: true,
      },
    },
  },
  orderBy: {
    generatedAt: 'desc',
  },
});

// Sumar totales
const summary = await prisma.commissionRecord.aggregate({
  where: {
    userId: userId,
    generatedAt: {
      gte: startDate,
      lte: endDate,
    },
  },
  _sum: {
    commissionAmount: true,
    laborAmount: true,
  },
  _count: true,
});
```

### 4.3 Reportes del Taller

```typescript
// Ingresos por periodo
const revenue = await prisma.workOrder.aggregate({
  where: {
    tenantId: tenantId,
    completedAt: {
      gte: startDate,
      lte: endDate,
    },
    status: {
      in: ['COMPLETED', 'DELIVERED'],
    },
  },
  _sum: {
    total: true,
    laborSubtotal: true,
    partsSubtotal: true,
  },
  _count: true,
});

// Top servicios
const topServices = await prisma.workOrderLaborLine.groupBy({
  by: ['serviceId'],
  where: {
    workOrder: {
      tenantId: tenantId,
      completedAt: {
        gte: startDate,
        lte: endDate,
      },
    },
  },
  _sum: {
    subtotal: true,
  },
  _count: true,
  orderBy: {
    _sum: {
      subtotal: 'desc',
    },
  },
  take: 10,
});
```

---

## Siguiente: Endpoints de la API

En el siguiente documento (`API.md`) encontrarás:
- Definición completa de endpoints REST
- Ejemplos de request/response
- Códigos de estado HTTP
- Headers requeridos
