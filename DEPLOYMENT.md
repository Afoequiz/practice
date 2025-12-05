# Deployment y Escalabilidad

## 1. Configuración Inicial de Desarrollo

### 1.1 Requisitos Previos

```bash
# Software necesario
- Node.js 20.x LTS
- PostgreSQL 15.x
- Redis 7.x
- Docker y Docker Compose
- Git
```

### 1.2 Setup del Proyecto

```bash
# Clonar el repositorio
git clone <repo-url>
cd saas-mechanic-workshop

# Instalar dependencias del backend
cd backend
npm install

# Instalar dependencias del frontend
cd ../frontend
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus configuraciones locales
```

### 1.3 Variables de Entorno

#### Backend (.env)

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/mechanic_workshop?schema=public"

# JWT
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="your-super-secret-refresh-key"
JWT_REFRESH_EXPIRES_IN="7d"

# Redis
REDIS_HOST="localhost"
REDIS_PORT=6379
REDIS_PASSWORD=""

# App
PORT=3000
NODE_ENV="development"

# CORS
CORS_ORIGIN="http://localhost:3001"

# Upload
MAX_FILE_SIZE=10485760  # 10MB
UPLOAD_DEST="./uploads"

# AWS S3 (opcional para producción)
AWS_ACCESS_KEY_ID=""
AWS_SECRET_ACCESS_KEY=""
AWS_S3_BUCKET=""
AWS_REGION="us-east-1"

# Email (SendGrid, SES, etc.)
EMAIL_FROM="noreply@yourapp.com"
SENDGRID_API_KEY=""

# Monitoring
SENTRY_DSN=""
```

#### Frontend (.env.local)

```env
NEXT_PUBLIC_API_URL="http://localhost:3000/api"
NEXT_PUBLIC_APP_URL="http://localhost:3001"
NEXT_PUBLIC_APP_NAME="Taller Mecánico SaaS"
```

### 1.4 Iniciar Desarrollo con Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
      POSTGRES_DB: mechanic_workshop
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://user:password@postgres:5432/mechanic_workshop
      REDIS_HOST: redis
    volumes:
      - ./backend:/app
      - /app/node_modules
    depends_on:
      - postgres
      - redis
    command: npm run start:dev

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    ports:
      - "3001:3001"
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:3000/api
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next
    command: npm run dev

volumes:
  postgres_data:
  redis_data:
```

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f backend

# Ejecutar migraciones
docker-compose exec backend npx prisma migrate dev

# Seed inicial
docker-compose exec backend npx prisma db seed

# Parar servicios
docker-compose down
```

---

## 2. Estrategia de Deployment

### 2.1 Entornos

```
Development → Staging → Production

Development:
- Local con Docker Compose
- Base de datos local
- Sin caché Redis (opcional)

Staging:
- VPS (DigitalOcean, Linode, etc.)
- Base de datos compartida
- Dominio: staging.yourapp.com

Production:
- Cloud provider (AWS, GCP, Azure)
- Base de datos managed (RDS, Cloud SQL)
- Dominio: app.yourapp.com
- CDN para assets estáticos
```

### 2.2 Arquitectura de Producción (AWS)

```
┌─────────────────────────────────────────────────────────────┐
│                       Route 53 (DNS)                         │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│                    CloudFront (CDN)                          │
│  - Cache de assets estáticos                                │
│  - Certificado SSL                                          │
└───────────────────────────┬─────────────────────────────────┘
                            │
          ┌─────────────────┴──────────────────┐
          │                                    │
┌─────────▼──────────┐              ┌─────────▼──────────┐
│   S3 Bucket        │              │   ALB              │
│   (Frontend)       │              │   (Backend)        │
│   - Next.js static │              └──────────┬─────────┘
└────────────────────┘                         │
                                     ┌─────────┴─────────┐
                                     │                   │
                          ┌──────────▼────────┐ ┌────────▼─────────┐
                          │ ECS Fargate       │ │ ECS Fargate      │
                          │ (API Container 1) │ │ (API Container 2)│
                          └──────────┬────────┘ └────────┬─────────┘
                                     │                   │
                          ┌──────────┴───────────────────┘
                          │
        ┌─────────────────┼─────────────────┬──────────────────┐
        │                 │                 │                  │
┌───────▼───────┐ ┌───────▼───────┐ ┌──────▼────────┐ ┌──────▼──────┐
│ RDS Postgres  │ │ ElastiCache   │ │ S3 (Uploads)  │ │ CloudWatch  │
│ (Primary)     │ │ (Redis)       │ │               │ │ (Logs)      │
└───────┬───────┘ └───────────────┘ └───────────────┘ └─────────────┘
        │
┌───────▼───────┐
│ RDS Postgres  │
│ (Read Replica)│
└───────────────┘
```

### 2.3 Dockerfile de Producción

#### Backend Dockerfile

```dockerfile
# backend/Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copiar package files
COPY package*.json ./
COPY prisma ./prisma/

# Instalar dependencias
RUN npm ci

# Copiar código fuente
COPY . .

# Generar Prisma Client
RUN npx prisma generate

# Build
RUN npm run build

# Producción
FROM node:20-alpine

WORKDIR /app

# Copiar package files
COPY package*.json ./
COPY prisma ./prisma/

# Instalar solo dependencias de producción
RUN npm ci --only=production

# Copiar build desde builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Usuario no-root
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001
USER nestjs

EXPOSE 3000

CMD ["node", "dist/main"]
```

#### Frontend Dockerfile

```dockerfile
# frontend/Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build para producción
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Producción
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3001

ENV PORT=3001

CMD ["node", "server.js"]
```

---

## 3. CI/CD Pipeline (GitHub Actions)

### 3.1 Pipeline Completo

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches:
      - main
      - develop

env:
  AWS_REGION: us-east-1
  ECR_REPOSITORY_BACKEND: mechanic-backend
  ECR_REPOSITORY_FRONTEND: mechanic-frontend

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test_db
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install dependencies (Backend)
        working-directory: ./backend
        run: npm ci

      - name: Run linter
        working-directory: ./backend
        run: npm run lint

      - name: Run Prisma migrations
        working-directory: ./backend
        run: npx prisma migrate deploy
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db

      - name: Run tests
        working-directory: ./backend
        run: npm run test
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db

  build-and-deploy-backend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - uses: actions/checkout@v3

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1

      - name: Build, tag, and push backend image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          IMAGE_TAG: ${{ github.sha }}
        run: |
          cd backend
          docker build -t $ECR_REGISTRY/$ECR_REPOSITORY_BACKEND:$IMAGE_TAG .
          docker push $ECR_REGISTRY/$ECR_REPOSITORY_BACKEND:$IMAGE_TAG
          docker tag $ECR_REGISTRY/$ECR_REPOSITORY_BACKEND:$IMAGE_TAG $ECR_REGISTRY/$ECR_REPOSITORY_BACKEND:latest
          docker push $ECR_REGISTRY/$ECR_REPOSITORY_BACKEND:latest

      - name: Update ECS service
        run: |
          aws ecs update-service \
            --cluster mechanic-cluster \
            --service mechanic-backend-service \
            --force-new-deployment

  build-and-deploy-frontend:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'

      - name: Install dependencies
        working-directory: ./frontend
        run: npm ci

      - name: Build
        working-directory: ./frontend
        run: npm run build
        env:
          NEXT_PUBLIC_API_URL: ${{ secrets.NEXT_PUBLIC_API_URL }}

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}

      - name: Deploy to S3
        working-directory: ./frontend
        run: |
          aws s3 sync out/ s3://${{ secrets.S3_BUCKET }} --delete

      - name: Invalidate CloudFront
        run: |
          aws cloudfront create-invalidation \
            --distribution-id ${{ secrets.CLOUDFRONT_DISTRIBUTION_ID }} \
            --paths "/*"
```

---

## 4. Escalabilidad

### 4.1 Horizontal Scaling

#### Auto-scaling en AWS ECS

```json
{
  "serviceName": "mechanic-backend-service",
  "minCapacity": 2,
  "maxCapacity": 10,
  "targetTrackingScaling": {
    "targetValue": 75.0,
    "scaleInCooldown": 300,
    "scaleOutCooldown": 60,
    "predefinedMetric": "ECSServiceAverageCPUUtilization"
  }
}
```

### 4.2 Database Scaling

#### Read Replicas

```typescript
// Configuración de Prisma con read replicas
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL, // Primary (write)
    },
  },
});

// Para queries de solo lectura, usar replica
const readReplica = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_READ_REPLICA_URL,
    },
  },
});

// Uso:
// Escrituras
await prisma.workOrder.create({ data });

// Lecturas
const workOrders = await readReplica.workOrder.findMany();
```

#### Connection Pooling

```env
DATABASE_URL="postgresql://user:password@host:5432/db?schema=public&connection_limit=20&pool_timeout=20"
```

### 4.3 Caching Strategy

#### Redis Multi-tier Cache

```typescript
// lib/cache.service.ts
import { Injectable } from '@nestjs/common';
import { RedisService } from './redis.service';

@Injectable()
export class CacheService {
  constructor(private redis: RedisService) {}

  // Tier 1: In-memory cache (muy corta duración)
  private memoryCache = new Map<string, { data: any; expires: number }>();

  async get<T>(key: string): Promise<T | null> {
    // 1. Intentar memory cache
    const memCached = this.memoryCache.get(key);
    if (memCached && memCached.expires > Date.now()) {
      return memCached.data;
    }

    // 2. Intentar Redis
    const cached = await this.redis.get(key);
    if (cached) {
      const data = JSON.parse(cached);
      // Guardar en memory cache
      this.memoryCache.set(key, {
        data,
        expires: Date.now() + 60000, // 1 minuto
      });
      return data;
    }

    return null;
  }

  async set(key: string, value: any, ttl: number = 3600): Promise<void> {
    await this.redis.setex(key, ttl, JSON.stringify(value));

    // También en memory cache
    this.memoryCache.set(key, {
      data: value,
      expires: Date.now() + Math.min(ttl * 1000, 60000),
    });
  }
}

// Uso en servicios:
@Injectable()
export class WorkOrdersService {
  constructor(private cache: CacheService) {}

  async findOne(id: string) {
    const cacheKey = `work-order:${id}`;

    // Intentar cache
    const cached = await this.cache.get(cacheKey);
    if (cached) return cached;

    // Si no está, obtener de DB
    const workOrder = await this.prisma.workOrder.findUnique({ where: { id } });

    // Guardar en cache (5 minutos)
    await this.cache.set(cacheKey, workOrder, 300);

    return workOrder;
  }
}
```

### 4.4 Background Jobs con BullMQ

```typescript
// lib/queues/commission.queue.ts
import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Injectable()
export class CommissionQueue {
  constructor(
    @InjectQueue('commissions') private commissionQueue: Queue,
  ) {}

  async calculateForWorkOrder(workOrderId: string) {
    await this.commissionQueue.add(
      'calculate',
      { workOrderId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 3600, // Mantener completados por 1 hora
        },
        removeOnFail: {
          age: 86400, // Mantener fallidos por 24 horas
        },
      },
    );
  }
}

// Processor
@Processor('commissions')
export class CommissionProcessor {
  constructor(private commissionsService: CommissionsService) {}

  @Process('calculate')
  async handleCalculate(job: Job<{ workOrderId: string }>) {
    const { workOrderId } = job.data;
    await this.commissionsService.calculateCommissionsForWorkOrder(
      workOrderId,
    );
  }
}
```

---

## 5. Monitoreo y Observabilidad

### 5.1 Health Checks

```typescript
// health/health.controller.ts
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: PrismaHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
    ]);
  }
}
```

### 5.2 Logging con Winston

```typescript
// logger.config.ts
import * as winston from 'winston';
import 'winston-daily-rotate-file';

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
    ),
  }),
];

if (process.env.NODE_ENV === 'production') {
  transports.push(
    new winston.transports.DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      level: 'error',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
    }),
    new winston.transports.DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
    }),
  );
}

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  transports,
});
```

### 5.3 Métricas con Prometheus

```typescript
// metrics/metrics.controller.ts
import { Controller, Get } from '@nestjs/common';
import { register, Counter, Histogram } from 'prom-client';

// Definir métricas
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
});

export const workOrdersCreated = new Counter({
  name: 'work_orders_created_total',
  help: 'Total number of work orders created',
  labelNames: ['tenant_id'],
});

export const commissionsCalculated = new Counter({
  name: 'commissions_calculated_total',
  help: 'Total number of commissions calculated',
  labelNames: ['tenant_id', 'user_role'],
});

@Controller('metrics')
export class MetricsController {
  @Get()
  async getMetrics() {
    return register.metrics();
  }
}
```

---

## 6. Backups

### 6.1 Backup Automático de PostgreSQL

```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_NAME="mechanic_workshop"

# Crear backup
pg_dump -h $DB_HOST -U $DB_USER $DB_NAME | gzip > $BACKUP_DIR/backup_${DATE}.sql.gz

# Subir a S3
aws s3 cp $BACKUP_DIR/backup_${DATE}.sql.gz s3://your-backup-bucket/postgres/

# Limpiar backups locales viejos (mantener últimos 7 días)
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +7 -delete

# Limpiar backups en S3 viejos (mantener últimos 30 días)
aws s3 ls s3://your-backup-bucket/postgres/ | while read -r line;
do
  createDate=$(echo $line|awk {'print $1" "$2'})
  createDate=$(date -d "$createDate" +%s)
  olderThan=$(date -d "30 days ago" +%s)
  if [[ $createDate -lt $olderThan ]]; then
    fileName=$(echo $line|awk {'print $4'})
    if [[ $fileName != "" ]]; then
      aws s3 rm s3://your-backup-bucket/postgres/$fileName
    fi
  fi
done
```

### 6.2 Cron Job para Backups

```bash
# Agregar a crontab
0 2 * * * /path/to/backup.sh >> /var/log/backup.log 2>&1
```

---

## 7. Seguridad en Producción

### 7.1 Checklist de Seguridad

- ✅ HTTPS obligatorio con certificado válido (Let's Encrypt / ACM)
- ✅ Helmet.js configurado para headers de seguridad
- ✅ Rate limiting (express-rate-limit)
- ✅ CORS configurado correctamente
- ✅ Secrets en AWS Secrets Manager (no en .env)
- ✅ Database en VPC privada (no accesible desde internet)
- ✅ WAF configurado en CloudFront
- ✅ DDoS protection con AWS Shield
- ✅ Audit logging habilitado
- ✅ 2FA para usuarios admin
- ✅ Encriptación en reposo para RDS
- ✅ Backups automáticos y probados
- ✅ Monitoring y alertas configuradas

### 7.2 Secrets Management

```typescript
// secrets.service.ts
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

export class SecretsService {
  private client = new SecretsManagerClient({ region: 'us-east-1' });

  async getSecret(secretName: string): Promise<any> {
    const command = new GetSecretValueCommand({ SecretId: secretName });
    const response = await this.client.send(command);
    return JSON.parse(response.SecretString!);
  }
}

// Uso
const secrets = await secretsService.getSecret('prod/mechanic-app/db');
const dbUrl = secrets.DATABASE_URL;
```

---

## 8. Costos Estimados

### AWS (Para ~100 talleres activos)

```
ECS Fargate (2 tareas, 0.25 vCPU, 0.5GB cada):  ~$25/mes
RDS PostgreSQL (db.t3.small):                    ~$40/mes
ElastiCache Redis (cache.t3.micro):              ~$15/mes
S3 (uploads + frontend):                         ~$10/mes
CloudFront (CDN):                                ~$20/mes
ALB (Load Balancer):                             ~$20/mes
Route 53 (DNS):                                  ~$1/mes
CloudWatch (Logs y métricas):                    ~$10/mes
──────────────────────────────────────────────────────────
TOTAL ESTIMADO:                                  ~$141/mes
```

### Alternativa VPS (Más económica para empezar)

```
VPS (4GB RAM, 2 vCPU) - DigitalOcean:            ~$24/mes
Managed PostgreSQL (1GB):                        ~$15/mes
Managed Redis (256MB):                           ~$10/mes
S3/Spaces (almacenamiento):                      ~$5/mes
CDN:                                             ~$0/mes (incluido)
──────────────────────────────────────────────────────────
TOTAL ESTIMADO:                                  ~$54/mes
```

---

## Siguiente Paso

Con esta guía tienes todo lo necesario para deployar y escalar el sistema. Recomiendo empezar con la solución VPS para MVP y luego migrar a AWS cuando tengas validación de mercado.
