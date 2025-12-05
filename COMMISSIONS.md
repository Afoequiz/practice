# Sistema de Comisiones - Explicación Detallada

## Principio Fundamental

**Las comisiones se calculan ÚNICAMENTE sobre el monto de MANO DE OBRA, NUNCA sobre refacciones o productos.**

Este es el punto crítico del sistema: cuando un mecánico o asesor trabaja en una orden, su comisión se basa exclusivamente en el valor de su trabajo (labor), no en las partes que se utilizaron.

---

## 1. Jerarquía de Reglas de Comisión

El sistema busca la regla más específica aplicable. La prioridad es:

1. **Usuario específico + Servicio específico** (prioridad más alta)
2. **Usuario específico** (todos los servicios)
3. **Rol + Servicio específico**
4. **Rol general** (todos los servicios)

### Ejemplo de Jerarquía

```javascript
// Reglas configuradas:
Rule 1: role=MECHANIC, percentage=20%                    // Prioridad: 1
Rule 2: userId=usr001, percentage=25%                     // Prioridad: 5
Rule 3: userId=usr001, serviceId=srv005, percentage=30%  // Prioridad: 10

// Cuando Carlos (usr001) realiza:
// - Servicio srv001 (Cambio de aceite): Aplica Rule 2 → 25%
// - Servicio srv005 (Reparación general): Aplica Rule 3 → 30%

// Cuando Pedro (usr003, también MECHANIC) realiza:
// - Cualquier servicio: Aplica Rule 1 → 20%
```

---

## 2. Ejemplo Completo - Paso a Paso

### Escenario: Orden de Trabajo OT-2024-0145

**Cliente:** Roberto López
**Vehículo:** Toyota Camry 2020
**Fecha:** 16 de enero de 2024

#### Servicios Solicitados:

| Concepto | Tipo | Precio |
|----------|------|--------|
| Cambio de aceite (mano de obra) | Labor | $350.00 |
| Filtro de aceite | Refacción | $150.00 |
| Aceite sintético 5W-30 (5L) | Refacción | $450.00 |
| Cambio de frenos (mano de obra) | Labor | $1,200.00 |
| Pastillas de freno delanteras | Refacción | $700.00 |
| Líquido de frenos | Refacción | $180.00 |
| Alineación y balanceo (mano de obra) | Labor | $600.00 |

#### Totales de la Orden:

```
Subtotal Mano de Obra:  $2,150.00  ← Base para comisiones
Subtotal Refacciones:   $1,480.00  ← NO genera comisiones
───────────────────────────────────
Subtotal:               $3,630.00
IVA (16%):              $  580.80
───────────────────────────────────
TOTAL:                  $4,210.80
```

#### Participantes:

1. **Carlos Martínez** (Mecánico, usr001)
   - Realizó: Cambio de aceite + Cambio de frenos
   - Mano de obra atribuible: $350 + $1,200 = **$1,550.00**
   - Regla aplicable: 20% (regla general para mecánicos)

2. **María González** (Asesora de Servicio, usr002)
   - Creó y gestionó la orden
   - Mano de obra atribuible: Total de la orden = **$2,150.00**
   - Regla aplicable: 5% (regla general para asesores)

3. **Pedro Sánchez** (Mecánico, usr003)
   - Realizó: Alineación y balanceo
   - Mano de obra atribuible: **$600.00**
   - Regla aplicable: 20% (regla general para mecánicos)

### Cálculo de Comisiones:

#### Carlos Martínez:
```
Base:       $1,550.00
Porcentaje: 20%
Comisión:   $1,550.00 × 0.20 = $310.00
```

#### María González:
```
Base:       $2,150.00  (mano de obra total)
Porcentaje: 5%
Comisión:   $2,150.00 × 0.05 = $107.50
```

#### Pedro Sánchez:
```
Base:       $600.00
Porcentaje: 20%
Comisión:   $600.00 × 0.20 = $120.00
```

### Total de Comisiones Generadas:
```
$310.00 + $107.50 + $120.00 = $537.50
```

### Registros Creados en la Base de Datos:

```json
[
  {
    "id": "com001",
    "userId": "usr001",
    "userName": "Carlos Martínez",
    "workOrderId": "wo001",
    "orderNumber": "OT-2024-0145",
    "laborAmount": 1550.00,
    "percentageApplied": 20.00,
    "commissionAmount": 310.00,
    "status": "PENDING",
    "generatedAt": "2024-01-16T16:45:00Z"
  },
  {
    "id": "com002",
    "userId": "usr002",
    "userName": "María González",
    "workOrderId": "wo001",
    "orderNumber": "OT-2024-0145",
    "laborAmount": 2150.00,
    "percentageApplied": 5.00,
    "commissionAmount": 107.50,
    "status": "PENDING",
    "generatedAt": "2024-01-16T16:45:00Z"
  },
  {
    "id": "com003",
    "userId": "usr003",
    "userName": "Pedro Sánchez",
    "workOrderId": "wo001",
    "orderNumber": "OT-2024-0145",
    "laborAmount": 600.00,
    "percentageApplied": 20.00,
    "commissionAmount": 120.00,
    "status": "PENDING",
    "generatedAt": "2024-01-16T16:45:00Z"
  }
]
```

---

## 3. Ejemplo con Servicios por Hora

### Escenario: Reparación de Motor

**Servicio:** Reparación general de motor
**Tipo de precio:** Por hora ($500/hora)
**Tiempo trabajado:** 6.5 horas
**Mecánico:** Carlos Martínez (20% comisión)

#### Cálculo:

```
Horas trabajadas:  6.5
Precio por hora:   $500.00
───────────────────────────
Mano de obra:      6.5 × $500 = $3,250.00

Comisión:
Base:              $3,250.00
Porcentaje:        20%
───────────────────────────
Comisión total:    $3,250.00 × 0.20 = $650.00
```

---

## 4. Ejemplo con Múltiples Reglas

### Configuración de Reglas:

```javascript
// Regla 1: General para mecánicos
{
  role: "MECHANIC",
  percentage: 20.00,
  priority: 1
}

// Regla 2: Específica para Carlos en todos los servicios
{
  userId: "usr001",
  percentage: 25.00,
  priority: 5
}

// Regla 3: Específica para Carlos en reparaciones de transmisión
{
  userId: "usr001",
  serviceId: "srv010",  // Reparación de transmisión
  percentage: 30.00,
  priority: 10
}

// Regla 4: Específica para servicios de diagnóstico (cualquier mecánico)
{
  role: "MECHANIC",
  serviceId: "srv004",  // Diagnóstico
  percentage: 15.00,
  priority: 3
}
```

### Casos:

| Mecánico | Servicio | Regla Aplicada | % | Razón |
|----------|----------|----------------|---|-------|
| Carlos (usr001) | Cambio de aceite (srv001) | Regla 2 | 25% | Usuario específico > Rol |
| Carlos (usr001) | Reparación transmisión (srv010) | Regla 3 | 30% | Usuario+Servicio > Usuario |
| Carlos (usr001) | Diagnóstico (srv004) | Regla 2 | 25% | Usuario específico > Rol+Servicio |
| Pedro (usr003) | Cambio de aceite (srv001) | Regla 1 | 20% | Regla general |
| Pedro (usr003) | Diagnóstico (srv004) | Regla 4 | 15% | Rol+Servicio > Rol |

**Nota importante:** Cuando hay conflicto entre "Usuario específico (sin servicio)" y "Rol + Servicio específico", gana el usuario específico porque es más personalizado.

---

## 5. Dashboard del Usuario - Ejemplo Mensual

### Carlos Martínez - Enero 2024

```
┌─────────────────────────────────────────────────────────────┐
│              COMISIONES - ENERO 2024                        │
├─────────────────────────────────────────────────────────────┤
│  Total Comisiones:              $8,450.00                   │
│  Mano de Obra Generada:        $42,250.00                   │
│  Porcentaje Promedio:               20.00%                  │
│  Órdenes Completadas:                   28                  │
│  Ticket Promedio M.O.:          $1,509.00                   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              POR ESTADO                                     │
├─────────────────────────────────────────────────────────────┤
│  PENDIENTE (8):                 $2,100.00                   │
│  APROBADO (12):                 $3,850.00                   │
│  PAGADO (8):                    $2,500.00                   │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              DETALLE POR ORDEN                              │
├──────┬────────────┬─────────────┬──────────┬─────────┬──────┤
│ OT   │ Fecha      │ Cliente     │ Servicio │ M.O.    │ Com. │
├──────┼────────────┼─────────────┼──────────┼─────────┼──────┤
│ 0145 │ 16-Ene     │ R. López    │ Varios   │ $1,550  │ $310 │
│ 0147 │ 17-Ene     │ A. Ramírez  │ Frenos   │ $1,200  │ $240 │
│ 0150 │ 18-Ene     │ M. García   │ Aceite   │ $  350  │ $ 70 │
│ 0152 │ 19-Ene     │ J. Torres   │ Suspens. │ $2,800  │ $560 │
│ ...  │ ...        │ ...         │ ...      │ ...     │ ...  │
└──────┴────────────┴─────────────┴──────────┴─────────┴──────┘

┌─────────────────────────────────────────────────────────────┐
│              GRÁFICA SEMANAL                                │
├─────────────────────────────────────────────────────────────┤
│ Semana 1: ████████████████ $1,850                           │
│ Semana 2: ████████████████████ $2,450                       │
│ Semana 3: ██████████████ $1,680                             │
│ Semana 4: ████████████████████████ $2,470                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 6. Casos Edge y Cómo se Manejan

### 6.1 Orden Cancelada Después de Generar Comisiones

**Escenario:** Una OT se completa, se generan comisiones, pero luego el cliente cancela.

**Solución:**
```javascript
// Al cancelar la OT
await prisma.commissionRecord.updateMany({
  where: {
    workOrderId: workOrder.id,
    status: 'PENDING'
  },
  data: {
    status: 'CANCELLED',
    notes: 'Orden cancelada por el cliente'
  }
});

// Las comisiones ya APROBADAS o PAGADAS no se tocan
// Se notifica al admin para revisión manual
```

---

### 6.2 Orden Editada Después de Completarse

**Escenario:** Se completa una OT, se generan comisiones, pero luego se agregan servicios adicionales.

**Solución:**
```javascript
// Opción 1: Regenerar todas las comisiones
// - Cancelar comisiones pendientes
// - Generar nuevas comisiones con los nuevos montos

// Opción 2: Generar comisiones incrementales
// - Solo calcular comisión sobre lo agregado
// - Crear nuevos registros de comisión

// Recomendado: Opción 2 para mantener auditoría clara
```

---

### 6.3 Usuario Sin Regla de Comisión

**Escenario:** Un mecánico no tiene regla de comisión configurada.

**Solución:**
```javascript
// Usar el defaultCommissionPercentage del usuario
const percentage =
  commissionRule?.percentage ||
  user.defaultCommissionPercentage ||
  0;

if (percentage === 0) {
  // Log warning pero no fallar
  logger.warn(`No commission rule for user ${user.id} on WO ${wo.id}`);
}

// Crear registro con 0% si aplica
await createCommissionRecord({
  userId: user.id,
  laborAmount: amount,
  percentageApplied: percentage,
  commissionAmount: amount * (percentage / 100),
  notes: percentage === 0 ? 'No commission rule configured' : null
});
```

---

### 6.4 Múltiples Mecánicos en una Misma Línea de Servicio

**Escenario:** Dos mecánicos trabajan juntos en un servicio (ej: reparación de motor compleja).

**Solución:**
```javascript
// Opción 1: Dividir el monto equitativamente
// Labor = $2,000, 2 mecánicos
// Cada uno: $1,000 base para comisión

// Opción 2: Asignar porcentaje de participación
// Mecánico A: 70% del trabajo = $1,400 base
// Mecánico B: 30% del trabajo = $600 base

// Implementación recomendada:
// Crear una tabla intermedia: WorkOrderLaborLineAssignments
{
  workOrderLaborLineId: "wol001",
  userId: "usr001",
  participationPercentage: 70.00,
  laborAmount: 1400.00  // Calculado
}
```

---

### 6.5 Descuento Aplicado a la Orden

**Escenario:** Se aplica un descuento del 10% a toda la orden.

**Solución:**
```javascript
// El descuento se distribuye proporcionalmente entre labor y parts

// Original:
// Labor: $2,000
// Parts: $1,000
// Total: $3,000

// Descuento 10% ($300):
// Labor descuento: $300 × (2000/3000) = $200
// Parts descuento: $300 × (1000/3000) = $100

// Labor final para comisión: $1,800
// Parts final: $900

// Código:
const laborDiscount = discount * (laborSubtotal / subtotal);
const partsDiscount = discount * (partsSubtotal / subtotal);

const finalLaborAmount = laborSubtotal - laborDiscount;

// Comisiones se calculan sobre finalLaborAmount
```

---

## 7. Flujo de Estados de Comisiones

```
┌──────────┐
│ PENDING  │  ← Generada automáticamente al completar OT
└────┬─────┘
     │
     ▼
┌──────────┐
│ APPROVED │  ← Admin del taller aprueba las comisiones
└────┬─────┘     (revisión de que todo está correcto)
     │
     ▼
┌──────────┐
│   PAID   │  ← Se registra el pago real al empleado
└──────────┘

     O
     │
     ▼
┌──────────┐
│CANCELLED │  ← Orden cancelada o error en el cálculo
└──────────┘
```

---

## 8. Reportes y Analytics

### 8.1 Top Performers del Mes

```sql
SELECT
  u.id,
  u.firstName,
  u.lastName,
  COUNT(DISTINCT cr.workOrderId) as orders_count,
  SUM(cr.laborAmount) as total_labor,
  SUM(cr.commissionAmount) as total_commissions,
  AVG(cr.percentageApplied) as avg_percentage
FROM CommissionRecord cr
JOIN User u ON cr.userId = u.id
WHERE cr.tenantId = $tenantId
  AND cr.generatedAt >= $startDate
  AND cr.generatedAt <= $endDate
  AND cr.status IN ('APPROVED', 'PAID')
GROUP BY u.id
ORDER BY total_commissions DESC
LIMIT 10;
```

### 8.2 Proyección de Comisiones Pendientes

```javascript
// Dashboard para el admin: "¿Cuánto debo en comisiones?"
const pendingCommissions = await prisma.commissionRecord.groupBy({
  by: ['status'],
  where: {
    tenantId: tenantId,
    status: {
      in: ['PENDING', 'APPROVED']
    }
  },
  _sum: {
    commissionAmount: true
  }
});

// Resultado:
{
  PENDING: $12,450.00,   // Generadas pero no revisadas
  APPROVED: $8,200.00,   // Aprobadas pero no pagadas
  TOTAL_OWED: $20,650.00
}
```

---

## 9. Automatizaciones Recomendadas

### 9.1 Auto-aprobación de Comisiones

```javascript
// Para talleres pequeños: auto-aprobar comisiones menores
if (commissionAmount < 500 && user.tenantRole === 'MECHANIC') {
  commission.status = 'APPROVED';
  commission.approvedAt = new Date();
  commission.notes = 'Auto-aprobado (monto menor a $500)';
}
```

### 9.2 Notificaciones

```javascript
// Cuando se genera una comisión
await sendNotification({
  userId: mechanic.id,
  type: 'COMMISSION_GENERATED',
  title: 'Nueva comisión generada',
  message: `Se generó una comisión de $${amount} por la OT ${orderNumber}`,
  link: `/commissions`
});

// Cuando se aprueba
await sendNotification({
  userId: mechanic.id,
  type: 'COMMISSION_APPROVED',
  title: 'Comisión aprobada',
  message: `Tu comisión de $${amount} ha sido aprobada y está pendiente de pago`
});

// Cuando se paga
await sendNotification({
  userId: mechanic.id,
  type: 'COMMISSION_PAID',
  title: 'Comisión pagada',
  message: `Se ha registrado el pago de tu comisión por $${amount}`
});
```

---

## 10. Validaciones Importantes

```typescript
class CommissionService {

  async calculateCommissions(workOrder: WorkOrder) {
    // 1. Validar que la orden esté completada
    if (!['COMPLETED', 'DELIVERED'].includes(workOrder.status)) {
      throw new Error('Cannot calculate commissions for non-completed order');
    }

    // 2. Validar que no existan comisiones ya generadas
    const existing = await prisma.commissionRecord.findFirst({
      where: {
        workOrderId: workOrder.id,
        status: { not: 'CANCELLED' }
      }
    });

    if (existing) {
      throw new Error('Commissions already generated for this order');
    }

    // 3. Validar que haya mano de obra
    if (workOrder.laborSubtotal <= 0) {
      logger.info(`No labor in WO ${workOrder.id}, skipping commission calculation`);
      return [];
    }

    // 4. Obtener líneas de labor con usuarios asignados
    const laborLines = await prisma.workOrderLaborLine.findMany({
      where: { workOrderId: workOrder.id },
      include: {
        assignedTo: true,
        service: true
      }
    });

    const commissions = [];

    // 5. Calcular por cada línea
    for (const line of laborLines) {
      if (!line.assignedTo) continue;

      const rule = await this.findBestCommissionRule(
        workOrder.tenantId,
        line.assignedTo.id,
        line.assignedTo.tenantRole,
        line.serviceId
      );

      const percentage =
        rule?.percentage ||
        line.assignedTo.defaultCommissionPercentage ||
        0;

      commissions.push({
        tenantId: workOrder.tenantId,
        userId: line.assignedTo.id,
        workOrderId: workOrder.id,
        workOrderLaborLineId: line.id,
        laborAmount: line.subtotal,
        percentageApplied: percentage,
        commissionAmount: line.subtotal * (percentage / 100),
        status: 'PENDING',
        generatedAt: new Date()
      });
    }

    // 6. Crear registros
    return await prisma.commissionRecord.createMany({
      data: commissions
    });
  }

  private async findBestCommissionRule(
    tenantId: string,
    userId: string,
    role: TenantRole,
    serviceId: string
  ) {
    // Buscar en orden de prioridad
    const rules = await prisma.commissionRule.findMany({
      where: {
        tenantId,
        isActive: true,
        validFrom: { lte: new Date() },
        OR: [
          { validTo: null },
          { validTo: { gte: new Date() }}
        ],
        OR: [
          // Usuario + Servicio
          { userId, serviceId },
          // Usuario (cualquier servicio)
          { userId, serviceId: null },
          // Rol + Servicio
          { role, serviceId },
          // Rol (cualquier servicio)
          { role, serviceId: null }
        ]
      },
      orderBy: {
        priority: 'desc'
      }
    });

    return rules[0]; // La de mayor prioridad
  }
}
```

---

## 11. Consideraciones de Performance

### 11.1 Indexación

```prisma
@@index([tenantId, userId, status])
@@index([tenantId, userId, generatedAt])
@@index([workOrderId])
```

### 11.2 Caching

```typescript
// Cache de reglas de comisión (cambian poco)
const cacheKey = `commission-rules:${tenantId}`;
let rules = await redis.get(cacheKey);

if (!rules) {
  rules = await prisma.commissionRule.findMany({
    where: { tenantId, isActive: true }
  });
  await redis.setex(cacheKey, 3600, JSON.stringify(rules));
}
```

### 11.3 Background Jobs

```typescript
// Calcular comisiones en background para no bloquear
await queue.add('calculate-commissions', {
  workOrderId: workOrder.id
}, {
  priority: 2,
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000
  }
});
```

---

## Siguiente: Código Backend

En los siguientes archivos encontrarás:
- Implementación completa del servicio de comisiones
- Controladores y DTOs
- Servicios de órdenes de trabajo
- Tests unitarios
