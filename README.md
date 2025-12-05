# SaaS Multi-Tenant para Talleres Mecánicos

Sistema completo de gestión para talleres mecánicos con énfasis en el control de comisiones sobre mano de obra.

---

## 🎯 Visión General

Este es un **SaaS multi-tenant completo** diseñado específicamente para digitalizar la operación de talleres mecánicos. El sistema permite que múltiples talleres operen de forma independiente en una misma plataforma, con un súper-admin que gestiona todos los tenants.

### Características Principales

✅ **Multi-tenant con aislamiento completo de datos**
✅ **Sistema de comisiones automático sobre mano de obra**
✅ **Gestión completa de órdenes de trabajo**
✅ **CRM de clientes y vehículos**
✅ **Control de inventario de refacciones**
✅ **Catálogo de servicios personalizable**
✅ **Dashboard individual de comisiones para cada usuario**
✅ **Reportes y analytics en tiempo real**
✅ **Gestión de citas y agenda**
✅ **Sistema de pagos y facturación**
✅ **Roles y permisos granulares**
✅ **Arquitectura escalable y mantenible**

---

## 📚 Documentación

La documentación completa del proyecto está organizada en los siguientes archivos:

### 1. [ARCHITECTURE.md](./ARCHITECTURE.md)
Documento maestro de arquitectura con:
- Stack tecnológico y justificación
- Estrategia multi-tenant
- Arquitectura de capas del backend
- Modelo de roles y permisos
- Sistema de autenticación
- Patrones de componentes del frontend
- Estrategias de performance y escalabilidad

### 2. [DATABASE.md](./DATABASE.md)
Modelo de datos completo con:
- Diagrama entidad-relación conceptual
- Esquema completo de Prisma
- Estrategias de migración
- Queries comunes y ejemplos
- Seed data inicial

### 3. [API.md](./API.md)
Documentación completa de la API REST:
- Todos los endpoints con ejemplos de request/response
- Autenticación y autorización
- Códigos de estado HTTP
- Manejo de errores
- Rate limiting

### 4. [COMMISSIONS.md](./COMMISSIONS.md)
Explicación detallada del sistema de comisiones:
- Principio fundamental (solo mano de obra)
- Jerarquía de reglas de comisión
- Ejemplos numéricos paso a paso
- Casos edge y cómo se manejan
- Dashboard de comisiones
- Flujo de estados

### 5. [DEPLOYMENT.md](./DEPLOYMENT.md)
Guía completa de deployment y operaciones:
- Configuración de desarrollo local
- Docker Compose setup
- CI/CD con GitHub Actions
- Deployment a AWS
- Estrategias de escalabilidad
- Monitoreo y observabilidad
- Backups y disaster recovery
- Costos estimados

---

## 🚀 Quick Start

### Requisitos Previos

```bash
- Node.js 20.x LTS
- PostgreSQL 15.x
- Redis 7.x (opcional para desarrollo)
- Docker y Docker Compose (recomendado)
```

### Instalación Rápida con Docker

```bash
# 1. Clonar el repositorio
git clone <repo-url>
cd saas-mechanic-workshop

# 2. Configurar variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 3. Iniciar servicios con Docker Compose
docker-compose up -d

# 4. Ejecutar migraciones
docker-compose exec backend npx prisma migrate dev

# 5. Seed inicial (datos de ejemplo)
docker-compose exec backend npx prisma db seed

# 6. Acceder a la aplicación
# Frontend: http://localhost:3001
# Backend API: http://localhost:3000
# API Docs: http://localhost:3000/api/docs
```

### Instalación Manual (sin Docker)

```bash
# 1. Instalar dependencias del backend
cd backend
npm install

# 2. Configurar base de datos
# Crear database en PostgreSQL
createdb mechanic_workshop

# 3. Configurar .env
cp .env.example .env
# Editar .env con tu configuración

# 4. Ejecutar migraciones
npx prisma migrate dev

# 5. Seed inicial
npx prisma db seed

# 6. Iniciar backend
npm run start:dev

# En otra terminal:
# 7. Instalar dependencias del frontend
cd frontend
npm install

# 8. Configurar .env.local
cp .env.example .env.local

# 9. Iniciar frontend
npm run dev
```

---

## 🏗️ Stack Tecnológico

### Backend
- **Runtime**: Node.js 20.x
- **Lenguaje**: TypeScript 5.x
- **Framework**: NestJS 10.x
- **ORM**: Prisma 5.x
- **Base de datos**: PostgreSQL 15.x
- **Cache**: Redis 7.x
- **Autenticación**: JWT + Refresh Tokens
- **Validación**: class-validator + class-transformer
- **Documentación**: Swagger/OpenAPI

### Frontend
- **Framework**: Next.js 14.x (App Router)
- **Lenguaje**: TypeScript 5.x
- **UI**: React 18.x
- **Estilos**: TailwindCSS 3.x
- **Componentes**: shadcn/ui (Radix UI + Tailwind)
- **Gráficas**: Recharts
- **Estado**: Zustand + TanStack Query
- **Forms**: React Hook Form + Zod

---

## 📊 Sistema de Comisiones - Concepto Clave

### Principio Fundamental

**Las comisiones se calculan ÚNICAMENTE sobre el monto de MANO DE OBRA, NUNCA sobre refacciones o productos.**

### Ejemplo Rápido

```
Orden de Trabajo OT-2024-0145:
├─ Mano de obra:
│  ├─ Cambio de aceite: $350    ← Genera comisión
│  └─ Cambio de frenos: $1,200  ← Genera comisión
│
├─ Refacciones:
│  ├─ Filtro de aceite: $150    ← NO genera comisión
│  ├─ Pastillas de freno: $700  ← NO genera comisión
│  └─ Líquido de frenos: $180   ← NO genera comisión
│
└─ TOTALES:
   ├─ Mano de obra: $1,550 → Base para comisiones
   └─ Refacciones: $1,030  → NO afecta comisiones

Comisión del mecánico (20%):
$1,550 × 20% = $310.00
```

### Generación Automática

Las comisiones se generan **automáticamente** cuando una orden de trabajo cambia a estado `COMPLETED`:

```typescript
// Al completar una OT, el sistema:
1. Valida que la orden esté lista
2. Obtiene todas las líneas de mano de obra
3. Busca la regla de comisión aplicable para cada usuario
4. Calcula el monto de comisión
5. Crea registros en estado PENDING
6. Notifica a los usuarios
```

Para más detalles, ver [COMMISSIONS.md](./COMMISSIONS.md).

---

## 👥 Roles y Permisos

### Nivel Global (Plataforma)
- **SUPER_ADMIN**: Gestiona todos los tenants, ve métricas globales

### Nivel Tenant (Taller)
- **OWNER**: Dueño del taller, acceso total
- **ADMIN**: Administrador, acceso total excepto eliminar taller
- **BRANCH_MANAGER**: Gerente de sucursal, gestiona su sucursal
- **SERVICE_ADVISOR**: Asesor de servicio, crea y gestiona OT
- **MECHANIC**: Mecánico, ve sus OT asignadas y comisiones
- **CASHIER**: Cajero, gestiona pagos y documentos de cobro
- **VIEWER**: Solo lectura

---

## 🗂️ Estructura del Proyecto

```
saas-mechanic-workshop/
├── backend/                      # API NestJS
│   ├── src/
│   │   ├── auth/                 # Autenticación
│   │   ├── tenants/              # Gestión de talleres
│   │   ├── users/                # Usuarios
│   │   ├── customers/            # CRM de clientes
│   │   ├── vehicles/             # Vehículos
│   │   ├── services/             # Catálogo de servicios
│   │   ├── products/             # Inventario
│   │   ├── work-orders/          # Órdenes de trabajo ⭐
│   │   ├── commissions/          # Sistema de comisiones ⭐
│   │   ├── appointments/         # Citas
│   │   ├── payments/             # Pagos
│   │   ├── reports/              # Reportes
│   │   └── common/               # Utilidades
│   ├── prisma/
│   │   └── schema.prisma         # Modelo de datos
│   └── package.json
│
├── frontend/                     # Next.js App
│   ├── app/
│   │   ├── (auth)/              # Rutas de autenticación
│   │   ├── (dashboard)/         # Rutas autenticadas
│   │   │   ├── work-orders/
│   │   │   ├── commissions/     # Dashboard de comisiones ⭐
│   │   │   ├── customers/
│   │   │   ├── inventory/
│   │   │   └── admin/
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                  # shadcn/ui components
│   │   ├── commissions/         # Componentes de comisiones
│   │   └── work-orders/
│   ├── lib/
│   │   ├── api/                 # API client
│   │   └── hooks/               # Custom hooks
│   └── package.json
│
├── docker-compose.yml
├── ARCHITECTURE.md              # 📖 Arquitectura completa
├── DATABASE.md                  # 📖 Modelo de datos
├── API.md                       # 📖 Documentación de API
├── COMMISSIONS.md               # 📖 Sistema de comisiones
├── DEPLOYMENT.md                # 📖 Deployment y ops
└── README.md                    # 📖 Este archivo
```

---

## 🔑 Credenciales de Prueba (después del seed)

### Super Admin (Plataforma)
```
Email: admin@saas-platform.com
Password: SuperSecure123!
```

### Taller Demo
```
Admin:
Email: admin@demo-taller.com
Password: Demo123!

Mecánico:
Email: mecanico@demo-taller.com
Password: Demo123!
```

---

## 📝 Ejemplos de Uso

### Crear una Orden de Trabajo (API)

```bash
POST /work-orders
Content-Type: application/json
Authorization: Bearer <token>

{
  "customerId": "cus001",
  "vehicleId": "veh001",
  "mileageIn": 45230,
  "description": "Cambio de aceite y revisión de frenos",
  "laborLines": [
    {
      "serviceId": "srv001",
      "assignedToId": "usr001",
      "quantity": 1,
      "unitPrice": 350.00
    }
  ],
  "partLines": [
    {
      "productId": "prd001",
      "quantity": 1,
      "unitPrice": 150.00
    }
  ]
}
```

### Completar OT y Generar Comisiones

```bash
POST /work-orders/:id/complete
Content-Type: application/json
Authorization: Bearer <token>

{
  "mileageOut": 45250,
  "customerNotes": "Vehículo listo para recoger"
}

# Respuesta:
{
  "workOrder": { ... },
  "commissionsGenerated": 2  # ← Se generaron 2 comisiones automáticamente
}
```

### Ver Mis Comisiones

```bash
GET /commissions/me/summary?from=2024-01-01&to=2024-01-31
Authorization: Bearer <token>

# Respuesta:
{
  "summary": {
    "totalCommissions": 8450.00,
    "totalLaborAmount": 42250.00,
    "averagePercentage": 20.00,
    "workOrdersCount": 28
  },
  "byStatus": {
    "PENDING": { "count": 5, "amount": 1800.00 },
    "APPROVED": { "count": 15, "amount": 6200.00 },
    "PAID": { "count": 8, "amount": 4450.00 }
  }
}
```

---

## 🧪 Testing

```bash
# Backend
cd backend

# Unit tests
npm run test

# Integration tests
npm run test:e2e

# Test coverage
npm run test:cov

# Frontend
cd frontend

# Tests
npm run test

# E2E tests (Playwright)
npm run test:e2e
```

---

## 📊 Monitoreo

### Health Check
```bash
GET http://localhost:3000/health

{
  "status": "ok",
  "info": {
    "database": { "status": "up" }
  }
}
```

### Métricas (Prometheus)
```bash
GET http://localhost:3000/metrics
```

---

## 🤝 Contribuir

Este es un proyecto de ejemplo/template. Si quieres contribuir:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

---

## 📄 Licencia

Este proyecto es un template educativo. Úsalo libremente para tus propios proyectos.

---

## 🎓 Lo que Aprendiste con este Template

Al estudiar este proyecto completo, has visto:

✅ Cómo diseñar un SaaS multi-tenant desde cero
✅ Arquitectura limpia con NestJS
✅ Modelo de datos complejo con Prisma
✅ Sistema de permisos y roles granular
✅ Lógica de negocio compleja (comisiones automáticas)
✅ API REST completa y bien documentada
✅ Frontend moderno con Next.js 14
✅ Componentes reutilizables con TailwindCSS
✅ Manejo de estado con Zustand + TanStack Query
✅ Autenticación JWT con refresh tokens
✅ Estrategias de caching multi-nivel
✅ Background jobs con colas
✅ Testing unitario e integración
✅ CI/CD con GitHub Actions
✅ Deployment a AWS
✅ Monitoreo y observabilidad

---

## 📞 Soporte

Para preguntas o issues:
- Revisa la documentación completa en los archivos .md
- Busca en los issues existentes
- Crea un nuevo issue si es necesario

---

## 🚀 Próximos Pasos Recomendados

1. **Estudia la arquitectura**: Lee [ARCHITECTURE.md](./ARCHITECTURE.md) para entender el diseño
2. **Explora el modelo de datos**: Revisa [DATABASE.md](./DATABASE.md) y el schema.prisma
3. **Entiende las comisiones**: Lee [COMMISSIONS.md](./COMMISSIONS.md) - es el corazón del sistema
4. **Prueba la API**: Usa [API.md](./API.md) como referencia
5. **Experimenta localmente**: Levanta el proyecto y haz cambios
6. **Personaliza**: Adapta el código a tus necesidades específicas
7. **Deploy**: Sigue [DEPLOYMENT.md](./DEPLOYMENT.md) para llevarlo a producción

---

## 💡 Casos de Uso Adicionales

Este template puede adaptarse fácilmente para:
- Talleres de reparación de electrodomésticos
- Servicios de plomería/electricidad
- Talleres de carpintería
- Servicios de mantenimiento en general
- Cualquier negocio que cobre mano de obra + productos

El sistema de comisiones es genérico y adaptable a cualquier modelo de negocio que necesite rastrear el desempeño individual de sus empleados.

---

**¡Buena suerte con tu implementación!** 🚀
