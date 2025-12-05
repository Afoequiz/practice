# Arquitectura del SaaS Multi-Tenant para Talleres Mecánicos

## 1. Resumen Ejecutivo de la Arquitectura

### Visión General
Sistema SaaS multi-tenant diseñado para digitalizar la operación completa de talleres mecánicos, con énfasis en el control de comisiones sobre mano de obra, gestión de órdenes de trabajo, inventario y CRM.

### Stack Tecnológico Seleccionado

#### Backend
- **Runtime**: Node.js 20.x LTS
- **Lenguaje**: TypeScript 5.x
- **Framework**: NestJS 10.x
  - **Razón**: Arquitectura modular, inyección de dependencias nativa, excelente integración con TypeScript, soporte empresarial
- **Base de datos**: PostgreSQL 15.x
  - **Razón**: Robustez, soporte ACID, excelente para multi-tenancy, índices avanzados, JSON nativo
- **ORM**: Prisma 5.x
  - **Razón**: Type-safe queries, migraciones automáticas, excelente DX, soporte multi-schema
- **Autenticación**: JWT + Refresh Tokens
- **Validación**: class-validator + class-transformer
- **Documentación API**: Swagger/OpenAPI

#### Frontend
- **Framework**: Next.js 14.x (App Router)
  - **Razón**: SSR/SSG, routing optimizado, API routes, excelente SEO, Image optimization
- **Lenguaje**: TypeScript 5.x
- **UI Framework**: React 18.x
- **Estilos**: TailwindCSS 3.x
  - **Razón**: Utility-first, altamente customizable, pequeño bundle size
- **Componentes**: shadcn/ui (Radix UI + Tailwind)
- **Gráficas**: Recharts
- **Manejo de estado**: Zustand + React Query (TanStack Query)
- **Forms**: React Hook Form + Zod

#### Infraestructura y DevOps
- **Containerización**: Docker + Docker Compose
- **Reverse Proxy**: Nginx
- **Storage**: AWS S3 / MinIO (para archivos adjuntos)
- **Cache**: Redis (para sesiones y caché de queries)
- **Colas**: BullMQ (para procesamiento asíncrono)
- **Logs**: Winston + ELK Stack
- **Monitoring**: Prometheus + Grafana

### Por qué este Stack

1. **TypeScript en todo el stack**: Type safety end-to-end, reduce bugs, mejora DX
2. **NestJS**: Estructura enterprise-ready, fácil de escalar y mantener
3. **Prisma**: Migraciones seguras, queries type-safe, excelente para multi-tenant
4. **Next.js**: Performance óptimo, SEO-friendly, excelente DX
5. **PostgreSQL**: Potente para datos relacionales complejos, JSON para flexibilidad

---

## 2. Estrategia Multi-Tenant

### Enfoque Seleccionado: **Shared Database + Tenant Column**

Usaremos una **única base de datos con columna `tenant_id`** en todas las tablas de negocio.

#### Ventajas
- ✅ Costo-efectivo (una sola DB)
- ✅ Fácil de mantener y migrar
- ✅ Backup y restore simplificados
- ✅ Queries cross-tenant para analytics globales
- ✅ Escalable hasta ~1000 tenants

#### Implementación
```typescript
// Todas las tablas de negocio tendrán:
model WorkOrder {
  id        String   @id @default(cuid())
  tenantId  String   // ← Columna obligatoria
  tenant    Tenant   @relation(fields: [tenantId], references: [id])
  // ... otros campos

  @@index([tenantId]) // Índice crítico para performance
}
```

#### Alternativa Considerada: Schema per Tenant
- Mejor aislamiento de datos
- Más complejo de mantener
- Dificulta migraciones
- **Recomendado solo si se supera 1000 tenants o hay requerimientos regulatorios estrictos**

### Seguridad y Aislamiento

#### 1. Middleware de Tenant Scoping
```typescript
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const user = req.user; // Del JWT
    if (user && user.tenantId) {
      req['tenantId'] = user.tenantId;
    }
    next();
  }
}
```

#### 2. Global Tenant Guard
```typescript
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Super-admin puede acceder a todo
    if (user.role === 'SUPER_ADMIN') return true;

    // Otros usuarios deben tener tenantId
    if (!request.tenantId) {
      throw new UnauthorizedException('Tenant context required');
    }

    return true;
  }
}
```

#### 3. Prisma Middleware para Auto-filtering
```typescript
prisma.$use(async (params, next) => {
  // Auto-inyectar tenantId en queries
  if (params.model && TENANT_MODELS.includes(params.model)) {
    if (params.action === 'findMany' || params.action === 'findFirst') {
      params.args.where = {
        ...params.args.where,
        tenantId: currentTenantId,
      };
    }
  }
  return next(params);
});
```

---

## 3. Arquitectura de Capas (Backend)

```
┌─────────────────────────────────────────┐
│         Controllers (REST API)          │
│  - Validación de entrada                │
│  - Mapeo de DTOs                        │
│  - HTTP responses                       │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│           Services (Lógica)             │
│  - Business logic                       │
│  - Orquestación                         │
│  - Cálculos de comisiones               │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│     Repositories (Acceso a Datos)       │
│  - Queries a DB                         │
│  - Filtrado por tenant                  │
│  - Transacciones                        │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│        Prisma ORM + PostgreSQL          │
└─────────────────────────────────────────┘
```

### Módulos NestJS

```
src/
├── auth/                    # Autenticación y autorización
│   ├── guards/
│   ├── strategies/
│   └── decorators/
├── tenants/                 # Gestión de talleres (super-admin)
├── users/                   # Gestión de usuarios del taller
├── customers/               # CRM de clientes
├── vehicles/                # Gestión de vehículos
├── services/                # Catálogo de servicios (mano de obra)
├── products/                # Inventario de refacciones
├── suppliers/               # Proveedores
├── work-orders/             # Órdenes de trabajo (core)
├── appointments/            # Citas y agenda
├── commissions/             # Sistema de comisiones
├── payments/                # Pagos y facturación
├── reports/                 # Reportes y analytics
├── common/                  # Utilidades compartidas
│   ├── decorators/
│   ├── guards/
│   ├── interceptors/
│   └── pipes/
└── prisma/                  # Prisma service
```

---

## 4. Modelo de Roles y Permisos

### Roles Globales (Platform-level)
```typescript
enum GlobalRole {
  SUPER_ADMIN = 'SUPER_ADMIN',  // Admin de la plataforma
}
```

### Roles del Tenant (Workshop-level)
```typescript
enum TenantRole {
  OWNER = 'OWNER',              // Dueño del taller
  ADMIN = 'ADMIN',              // Administrador
  BRANCH_MANAGER = 'BRANCH_MANAGER',  // Gerente de sucursal
  SERVICE_ADVISOR = 'SERVICE_ADVISOR', // Asesor de servicio
  MECHANIC = 'MECHANIC',        // Mecánico/técnico
  CASHIER = 'CASHIER',          // Cajero
  VIEWER = 'VIEWER',            // Solo lectura
}
```

### Matriz de Permisos

| Recurso | Super Admin | Owner/Admin | Branch Mgr | Advisor | Mechanic | Cashier |
|---------|-------------|-------------|------------|---------|----------|---------|
| **Tenants** | CRUD | Read (own) | - | - | - | - |
| **Users** | View all | CRUD | CRUD (branch) | Read | Read | Read |
| **Customers** | - | CRUD | CRUD | CRUD | Read | Read |
| **Vehicles** | - | CRUD | CRUD | CRUD | Read | Read |
| **Work Orders** | - | CRUD | CRUD | CRUD | Read (assigned) | Read |
| **Inventory** | - | CRUD | CRUD | Update | Read | Read |
| **Payments** | - | CRUD | Read | Read | - | CRUD |
| **Commissions** | View all | View all | View (branch) | View (own) | View (own) | - |
| **Reports** | All tenants | All | Branch | Own | Own | Own |

---

## 5. Flujo de Autenticación

```
┌──────────┐                 ┌──────────┐                 ┌──────────┐
│  Client  │                 │   API    │                 │    DB    │
└────┬─────┘                 └────┬─────┘                 └────┬─────┘
     │                            │                            │
     │ 1. POST /auth/login        │                            │
     │ { email, password }        │                            │
     ├───────────────────────────>│                            │
     │                            │ 2. Find user by email      │
     │                            ├───────────────────────────>│
     │                            │<───────────────────────────┤
     │                            │ 3. Verify password (bcrypt)│
     │                            │                            │
     │                            │ 4. Generate tokens         │
     │                            │    - Access token (15min)  │
     │                            │    - Refresh token (7d)    │
     │                            │                            │
     │ 5. Return tokens + user    │                            │
     │<───────────────────────────┤                            │
     │                            │                            │
     │ 6. Subsequent requests     │                            │
     │ Authorization: Bearer {jwt}│                            │
     ├───────────────────────────>│                            │
     │                            │ 7. Verify JWT              │
     │                            │ 8. Extract tenantId + role │
     │                            │ 9. Apply tenant filter     │
     │                            ├───────────────────────────>│
     │                            │<───────────────────────────┤
     │ 10. Return filtered data   │                            │
     │<───────────────────────────┤                            │
```

### JWT Payload
```typescript
interface JwtPayload {
  sub: string;           // userId
  email: string;
  tenantId: string | null; // null para super-admin
  role: TenantRole | GlobalRole;
  branchId?: string;     // opcional
  iat: number;
  exp: number;
}
```

---

## 6. Sistema de Comisiones - Arquitectura

### Principios Clave
1. **Solo mano de obra**: Refacciones y productos NO generan comisiones
2. **Múltiples participantes**: Varios usuarios pueden participar en una OT
3. **Flexible**: Diferentes % por rol, servicio, o usuario específico
4. **Auditable**: Registro histórico completo
5. **Calculado automáticamente**: Al cerrar/completar una OT

### Flujo de Cálculo

```
Orden de Trabajo Completada
         │
         ▼
┌────────────────────────┐
│ Trigger: OT Status =   │
│ "COMPLETED" or         │
│ "DELIVERED"            │
└───────────┬────────────┘
            │
            ▼
┌────────────────────────┐
│ Por cada línea de      │
│ mano de obra:          │
│ 1. Obtener usuario(s)  │
│ 2. Obtener regla(s)    │
│ 3. Calcular comisión   │
│ 4. Crear registro      │
└───────────┬────────────┘
            │
            ▼
┌────────────────────────┐
│ CommissionRecord       │
│ - user_id              │
│ - amount_base          │
│ - percentage           │
│ - commission_amount    │
│ - status: PENDING      │
└────────────────────────┘
```

### Entidades del Sistema de Comisiones

```prisma
model CommissionRule {
  id              String   @id @default(cuid())
  tenantId        String

  // Scope de la regla (jerarquía: específico > general)
  userId          String?  // Si es específica para un usuario
  role            TenantRole? // Si es para un rol
  serviceId       String?  // Si es para un servicio específico

  percentage      Decimal  @db.Decimal(5, 2) // 0.00 - 100.00

  // Vigencia
  validFrom       DateTime @default(now())
  validTo         DateTime?

  isActive        Boolean  @default(true)

  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([tenantId, userId])
  @@index([tenantId, role])
}

model CommissionRecord {
  id                    String   @id @default(cuid())
  tenantId              String

  userId                String   // A quién se le paga
  user                  User     @relation(fields: [userId], references: [id])

  workOrderId           String
  workOrder             WorkOrder @relation(fields: [workOrderId], references: [id])

  workOrderLaborLineId  String?  // Línea específica si aplica

  // Montos
  laborAmount           Decimal  @db.Decimal(10, 2) // Base para comisión
  percentageApplied     Decimal  @db.Decimal(5, 2)
  commissionAmount      Decimal  @db.Decimal(10, 2) // Calculado

  // Estado
  status                CommissionStatus @default(PENDING)

  // Auditoría
  generatedAt           DateTime @default(now())
  approvedAt            DateTime?
  paidAt                DateTime?

  notes                 String?

  @@index([tenantId, userId, status])
  @@index([workOrderId])
}

enum CommissionStatus {
  PENDING    // Generada, esperando aprobación
  APPROVED   // Aprobada por admin
  PAID       // Pagada
  CANCELLED  // Cancelada
}
```

---

## 7. Arquitectura Frontend (Next.js)

### Estructura de Directorios

```
frontend/
├── app/                          # Next.js 14 App Router
│   ├── (auth)/                   # Grupo de rutas de auth
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/              # Rutas autenticadas
│   │   ├── layout.tsx            # Layout con sidebar
│   │   ├── page.tsx              # Dashboard principal
│   │   ├── customers/
│   │   ├── vehicles/
│   │   ├── work-orders/
│   │   ├── appointments/
│   │   ├── inventory/
│   │   ├── commissions/          # Dashboard de comisiones del usuario
│   │   └── admin/
│   │       ├── users/
│   │       ├── reports/
│   │       ├── settings/
│   │       └── commission-rules/
│   └── (super-admin)/            # Solo super-admin
│       └── tenants/
├── components/
│   ├── ui/                       # shadcn/ui components
│   ├── layout/
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── UserMenu.tsx
│   ├── customers/
│   ├── work-orders/
│   ├── commissions/
│   └── charts/
├── lib/
│   ├── api/                      # API client
│   ├── hooks/                    # Custom hooks
│   ├── utils/                    # Utilidades
│   └── stores/                   # Zustand stores
├── types/                        # TypeScript types
└── public/
```

### Patrón de Componentes

```typescript
// Server Component (default en App Router)
// - Fetch inicial de datos
// - SEO-friendly
// - Reduce JavaScript en el cliente

// Client Component (con 'use client')
// - Interactividad
// - Hooks (useState, useEffect)
// - Event handlers
```

### State Management

```typescript
// Global State: Zustand
// - Auth state
// - User preferences
// - Tenant config

// Server State: TanStack Query
// - API data fetching
// - Caching
// - Optimistic updates
// - Revalidation

// Form State: React Hook Form
// - Validación con Zod
// - Type-safe
```

---

## 8. Performance y Escalabilidad

### Database Optimizations

```sql
-- Índices críticos
CREATE INDEX idx_work_orders_tenant_status ON work_orders(tenant_id, status);
CREATE INDEX idx_work_orders_tenant_created ON work_orders(tenant_id, created_at DESC);
CREATE INDEX idx_commission_records_user_period ON commission_records(user_id, generated_at);
CREATE INDEX idx_vehicles_customer ON vehicles(customer_id);
```

### Caching Strategy

```typescript
// Redis para:
// 1. Sesiones de usuario
// 2. Resultados de queries pesadas (dashboards, reportes)
// 3. Catálogos (servicios, productos) - bajo cambio

// TTL sugeridos:
// - User session: 24h
// - Dashboard data: 5min
// - Catalogs: 1h
// - Commission summaries: 15min
```

### Background Jobs (BullMQ)

```typescript
// Queues:
// 1. commission-calculation: Calcular comisiones al cerrar OT
// 2. email-notifications: Enviar notificaciones
// 3. report-generation: Generar reportes pesados
// 4. data-export: Exportar datos a Excel/PDF
// 5. inventory-sync: Sincronizar inventario
```

### Horizontal Scaling

```
                    ┌─────────────┐
                    │ Load Balancer│
                    │   (Nginx)    │
                    └──────┬───────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
    ┌────▼────┐       ┌────▼────┐      ┌────▼────┐
    │ API     │       │ API     │      │ API     │
    │ Server 1│       │ Server 2│      │ Server 3│
    └────┬────┘       └────┬────┘      └────┬────┘
         │                 │                 │
         └─────────────────┼─────────────────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
         ┌────▼────┐  ┌────▼────┐  ┌───▼────┐
         │PostgreSQL│  │  Redis  │  │BullMQ  │
         │ Primary  │  │ Cluster │  │Workers │
         └────┬────┘  └─────────┘  └────────┘
              │
         ┌────▼────┐
         │PostgreSQL│
         │ Replica  │
         └──────────┘
```

---

## 9. Seguridad

### Checklist de Seguridad

- ✅ Passwords hasheados con bcrypt (cost factor: 12)
- ✅ JWTs con expiración corta (15min access, 7d refresh)
- ✅ HTTPS obligatorio en producción
- ✅ CORS configurado correctamente
- ✅ Rate limiting (express-rate-limit)
- ✅ Helmet.js para headers de seguridad
- ✅ Input validation en todos los endpoints (class-validator)
- ✅ SQL injection prevention (Prisma ORM)
- ✅ XSS prevention (sanitización de inputs)
- ✅ CSRF tokens para operaciones críticas
- ✅ Tenant isolation estricto (middleware + guards)
- ✅ Audit logs para operaciones sensibles
- ✅ Secrets en variables de entorno (.env)
- ✅ Backup automático de DB (diario)

### Audit Logging

```typescript
model AuditLog {
  id          String   @id @default(cuid())
  tenantId    String?
  userId      String
  action      String   // CREATE, UPDATE, DELETE
  resource    String   // work_order, customer, etc.
  resourceId  String
  changes     Json?    // Diff de cambios
  ipAddress   String
  userAgent   String
  createdAt   DateTime @default(now())

  @@index([tenantId, createdAt])
  @@index([userId, createdAt])
}
```

---

## 10. Monitoreo y Observabilidad

### Métricas Clave

```typescript
// Application Metrics (Prometheus)
- http_requests_total
- http_request_duration_seconds
- db_queries_total
- db_query_duration_seconds
- commission_calculations_total
- work_orders_created_total
- active_users_gauge
- tenants_total_gauge

// Business Metrics
- revenue_per_tenant
- work_orders_per_day
- average_ticket_value
- commission_payout_total
- inventory_turnover
```

### Health Checks

```typescript
// /health/live - Liveness probe
// /health/ready - Readiness probe

@Get('health/ready')
async healthCheck() {
  return {
    status: 'ok',
    database: await this.checkDatabase(),
    redis: await this.checkRedis(),
    timestamp: new Date().toISOString(),
  };
}
```

---

## 11. Testing Strategy

```typescript
// Unit Tests: 70%
// - Services (lógica de negocio)
// - Calculations (comisiones, totales)
// - Utilities

// Integration Tests: 20%
// - API endpoints
// - Database operations
// - Auth flow

// E2E Tests: 10%
// - User journeys críticos
// - OT creation flow
// - Commission calculation flow

// Tools:
// - Jest (unit/integration)
// - Supertest (API testing)
// - Playwright (E2E)
```

---

## 12. Deployment

### Environments

```
Development → Staging → Production

- Development: Local con Docker Compose
- Staging: VPS con DB shared (testing)
- Production: Cloud (AWS/GCP/Azure) con DB managed
```

### CI/CD Pipeline (GitHub Actions)

```yaml
on: push
  branches: [main, develop]

jobs:
  test:
    - Install dependencies
    - Run linter
    - Run unit tests
    - Run integration tests

  build:
    - Build Docker image
    - Push to registry

  deploy:
    - Deploy to staging (on develop)
    - Deploy to production (on main, manual approval)
```

---

## Siguiente: Modelo de Datos Detallado

En el siguiente documento (`DATABASE.md`) encontrarás:
- Diagrama ER completo
- Esquemas Prisma detallados
- Estrategias de migración
- Ejemplos de queries comunes
