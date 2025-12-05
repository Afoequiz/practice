# API REST - SaaS Talleres Mecánicos

## Base URL

```
Development: http://localhost:3000/api
Production: https://api.talleres-saas.com/api
```

## Autenticación

Todos los endpoints (excepto `/auth/*`) requieren un token JWT en el header:

```
Authorization: Bearer <access_token>
```

## Códigos de Estado HTTP

- `200 OK` - Éxito
- `201 Created` - Recurso creado exitosamente
- `204 No Content` - Éxito sin contenido de respuesta
- `400 Bad Request` - Datos inválidos
- `401 Unauthorized` - No autenticado o token inválido
- `403 Forbidden` - Sin permisos para el recurso
- `404 Not Found` - Recurso no encontrado
- `409 Conflict` - Conflicto (ej: email duplicado)
- `422 Unprocessable Entity` - Validación fallida
- `429 Too Many Requests` - Rate limit excedido
- `500 Internal Server Error` - Error del servidor

---

## 1. AUTENTICACIÓN

### 1.1 Registro de Nuevo Taller (Tenant)

Crea un nuevo taller en la plataforma con un usuario administrador.

**Endpoint:**
```
POST /auth/register-tenant
```

**Body:**
```json
{
  "tenant": {
    "businessName": "Taller Automotriz Express",
    "legalName": "Express Motors S.A. de C.V.",
    "taxId": "EXP123456ABC",
    "email": "contacto@express-taller.com",
    "phone": "+52 55 1234 5678",
    "country": "MX",
    "state": "CDMX",
    "city": "Ciudad de México"
  },
  "user": {
    "email": "admin@express-taller.com",
    "password": "SecurePassword123!",
    "firstName": "Juan",
    "lastName": "Pérez",
    "phone": "+52 55 8765 4321"
  }
}
```

**Response:** `201 Created`
```json
{
  "tenant": {
    "id": "clt1234567890",
    "businessName": "Taller Automotriz Express",
    "email": "contacto@express-taller.com",
    "status": "TRIAL",
    "plan": "BASIC",
    "createdAt": "2024-01-15T10:30:00Z"
  },
  "user": {
    "id": "usr9876543210",
    "email": "admin@express-taller.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "tenantRole": "OWNER"
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```

---

### 1.2 Login

**Endpoint:**
```
POST /auth/login
```

**Body:**
```json
{
  "email": "admin@express-taller.com",
  "password": "SecurePassword123!"
}
```

**Response:** `200 OK`
```json
{
  "user": {
    "id": "usr9876543210",
    "email": "admin@express-taller.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "tenantId": "clt1234567890",
    "tenantRole": "OWNER",
    "tenant": {
      "id": "clt1234567890",
      "businessName": "Taller Automotriz Express",
      "logo": "https://cdn.example.com/logos/express.png",
      "primaryColor": "#1E40AF"
    }
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": 900
  }
}
```

---

### 1.3 Refresh Token

**Endpoint:**
```
POST /auth/refresh
```

**Body:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response:** `200 OK`
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 900
}
```

---

### 1.4 Logout

**Endpoint:**
```
POST /auth/logout
```

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:** `204 No Content`

---

## 2. USUARIOS

### 2.1 Listar Usuarios del Taller

**Endpoint:**
```
GET /users
```

**Query Params:**
```
?page=1&limit=20&role=MECHANIC&search=carlos&branchId=brn123
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "usr001",
      "email": "mecanico@express-taller.com",
      "firstName": "Carlos",
      "lastName": "Martínez",
      "phone": "+52 55 9999 8888",
      "tenantRole": "MECHANIC",
      "branchId": "brn123",
      "branch": {
        "id": "brn123",
        "name": "Sucursal Centro"
      },
      "defaultCommissionPercentage": 20.00,
      "isActive": true,
      "createdAt": "2024-01-10T08:00:00Z"
    }
  ],
  "meta": {
    "total": 15,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

---

### 2.2 Crear Usuario

**Endpoint:**
```
POST /users
```

**Body:**
```json
{
  "email": "nuevo@express-taller.com",
  "password": "TempPassword123!",
  "firstName": "María",
  "lastName": "González",
  "phone": "+52 55 7777 6666",
  "tenantRole": "SERVICE_ADVISOR",
  "branchId": "brn123",
  "defaultCommissionPercentage": 5.00
}
```

**Response:** `201 Created`
```json
{
  "id": "usr002",
  "email": "nuevo@express-taller.com",
  "firstName": "María",
  "lastName": "González",
  "tenantRole": "SERVICE_ADVISOR",
  "isActive": true,
  "createdAt": "2024-01-20T14:30:00Z"
}
```

---

### 2.3 Actualizar Usuario

**Endpoint:**
```
PATCH /users/:id
```

**Body:**
```json
{
  "phone": "+52 55 7777 5555",
  "tenantRole": "BRANCH_MANAGER",
  "defaultCommissionPercentage": 10.00,
  "isActive": true
}
```

**Response:** `200 OK`
```json
{
  "id": "usr002",
  "email": "nuevo@express-taller.com",
  "firstName": "María",
  "lastName": "González",
  "phone": "+52 55 7777 5555",
  "tenantRole": "BRANCH_MANAGER",
  "defaultCommissionPercentage": 10.00,
  "updatedAt": "2024-01-21T09:15:00Z"
}
```

---

### 2.4 Eliminar Usuario

**Endpoint:**
```
DELETE /users/:id
```

**Response:** `204 No Content`

---

## 3. CLIENTES

### 3.1 Listar Clientes

**Endpoint:**
```
GET /customers
```

**Query Params:**
```
?page=1&limit=20&search=lopez&type=VIP
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "cus001",
      "firstName": "Roberto",
      "lastName": "López",
      "email": "roberto.lopez@email.com",
      "phone": "+52 55 1111 2222",
      "type": "VIP",
      "tags": ["VIP", "CLIENTE_FRECUENTE"],
      "createdAt": "2023-06-15T10:00:00Z",
      "_count": {
        "vehicles": 2,
        "workOrders": 15
      }
    }
  ],
  "meta": {
    "total": 245,
    "page": 1,
    "limit": 20,
    "totalPages": 13
  }
}
```

---

### 3.2 Obtener Cliente por ID

**Endpoint:**
```
GET /customers/:id
```

**Response:** `200 OK`
```json
{
  "id": "cus001",
  "firstName": "Roberto",
  "lastName": "López",
  "email": "roberto.lopez@email.com",
  "phone": "+52 55 1111 2222",
  "phoneAlt": "+52 55 3333 4444",
  "taxId": "LOPR850615ABC",
  "type": "VIP",
  "tags": ["VIP", "CLIENTE_FRECUENTE"],
  "notes": "Cliente preferente. Siempre solicita al mecánico Carlos.",
  "createdAt": "2023-06-15T10:00:00Z",
  "vehicles": [
    {
      "id": "veh001",
      "make": "Toyota",
      "model": "Camry",
      "year": 2020,
      "licensePlate": "ABC-123-D",
      "currentMileage": 45000
    },
    {
      "id": "veh002",
      "make": "Honda",
      "model": "CR-V",
      "year": 2022,
      "licensePlate": "XYZ-789-K",
      "currentMileage": 18000
    }
  ],
  "recentWorkOrders": [
    {
      "id": "wo001",
      "orderNumber": "OT-2024-0145",
      "vehicleId": "veh001",
      "status": "DELIVERED",
      "total": 3500.00,
      "createdAt": "2024-01-10T08:30:00Z"
    }
  ]
}
```

---

### 3.3 Crear Cliente

**Endpoint:**
```
POST /customers
```

**Body:**
```json
{
  "firstName": "Ana",
  "lastName": "Ramírez",
  "email": "ana.ramirez@email.com",
  "phone": "+52 55 5555 6666",
  "type": "REGULAR",
  "notes": "Nueva cliente, llegó por recomendación"
}
```

**Response:** `201 Created`
```json
{
  "id": "cus002",
  "firstName": "Ana",
  "lastName": "Ramírez",
  "email": "ana.ramirez@email.com",
  "phone": "+52 55 5555 6666",
  "type": "REGULAR",
  "createdAt": "2024-01-20T11:00:00Z"
}
```

---

### 3.4 Actualizar Cliente

**Endpoint:**
```
PATCH /customers/:id
```

**Body:**
```json
{
  "type": "VIP",
  "tags": ["VIP"],
  "notes": "Actualizado a VIP por volumen de servicios"
}
```

**Response:** `200 OK`

---

## 4. VEHÍCULOS

### 4.1 Listar Vehículos

**Endpoint:**
```
GET /vehicles
```

**Query Params:**
```
?customerId=cus001&search=camry
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "veh001",
      "customerId": "cus001",
      "customer": {
        "id": "cus001",
        "firstName": "Roberto",
        "lastName": "López"
      },
      "make": "Toyota",
      "model": "Camry",
      "year": 2020,
      "color": "Gris",
      "licensePlate": "ABC-123-D",
      "vin": "1HGBH41JXMN109186",
      "currentMileage": 45000,
      "createdAt": "2023-06-15T10:05:00Z"
    }
  ],
  "meta": {
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

---

### 4.2 Crear Vehículo

**Endpoint:**
```
POST /vehicles
```

**Body:**
```json
{
  "customerId": "cus001",
  "make": "Ford",
  "model": "F-150",
  "year": 2023,
  "color": "Negro",
  "licensePlate": "DEF-456-G",
  "vin": "1FTFW1E89NFA12345",
  "currentMileage": 5000,
  "engineType": "Gasolina",
  "transmission": "Automática"
}
```

**Response:** `201 Created`
```json
{
  "id": "veh003",
  "customerId": "cus001",
  "make": "Ford",
  "model": "F-150",
  "year": 2023,
  "licensePlate": "DEF-456-G",
  "createdAt": "2024-01-20T12:00:00Z"
}
```

---

## 5. SERVICIOS (Catálogo de Mano de Obra)

### 5.1 Listar Servicios

**Endpoint:**
```
GET /services
```

**Query Params:**
```
?isActive=true&category=Mantenimiento
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "srv001",
      "code": "SRV-001",
      "name": "Cambio de aceite",
      "description": "Cambio de aceite y filtro",
      "category": "Mantenimiento",
      "pricingType": "FIXED",
      "priceFixed": 350.00,
      "estimatedHours": 0.5,
      "isActive": true
    },
    {
      "id": "srv002",
      "code": "SRV-002",
      "name": "Alineación y balanceo",
      "category": "Mantenimiento",
      "pricingType": "FIXED",
      "priceFixed": 600.00,
      "estimatedHours": 1.0,
      "isActive": true
    }
  ],
  "meta": {
    "total": 25,
    "page": 1,
    "limit": 20,
    "totalPages": 2
  }
}
```

---

### 5.2 Crear Servicio

**Endpoint:**
```
POST /services
```

**Body:**
```json
{
  "code": "SRV-010",
  "name": "Cambio de transmisión",
  "description": "Cambio completo de transmisión automática",
  "category": "Reparación",
  "pricingType": "HOURLY",
  "pricePerHour": 500.00,
  "estimatedHours": 8.0
}
```

**Response:** `201 Created`

---

## 6. PRODUCTOS (Inventario)

### 6.1 Listar Productos

**Endpoint:**
```
GET /products
```

**Query Params:**
```
?search=filtro&category=Filtros&isActive=true&lowStock=true
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "prd001",
      "code": "FIL-001",
      "name": "Filtro de aceite Toyota",
      "category": "Filtros",
      "cost": 85.00,
      "price": 150.00,
      "stock": 15,
      "minStock": 10,
      "unit": "PZA",
      "isActive": true,
      "supplier": {
        "id": "sup001",
        "name": "Refacciones del Norte"
      }
    }
  ],
  "meta": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  }
}
```

---

### 6.2 Crear Producto

**Endpoint:**
```
POST /products
```

**Body:**
```json
{
  "code": "ACE-001",
  "name": "Aceite sintético 5W-30",
  "category": "Aceites",
  "cost": 280.00,
  "price": 450.00,
  "stock": 50,
  "minStock": 20,
  "unit": "LT",
  "supplierId": "sup001"
}
```

**Response:** `201 Created`

---

### 6.3 Actualizar Stock

**Endpoint:**
```
PATCH /products/:id/stock
```

**Body:**
```json
{
  "quantity": 30,
  "operation": "ADD",  // ADD | SUBTRACT | SET
  "notes": "Compra a proveedor - Factura #12345"
}
```

**Response:** `200 OK`
```json
{
  "id": "prd001",
  "code": "FIL-001",
  "name": "Filtro de aceite Toyota",
  "stock": 45,
  "updatedAt": "2024-01-20T15:30:00Z"
}
```

---

## 7. ÓRDENES DE TRABAJO (CORE)

### 7.1 Listar Órdenes de Trabajo

**Endpoint:**
```
GET /work-orders
```

**Query Params:**
```
?page=1&limit=20&status=IN_PROGRESS&customerId=cus001&vehicleId=veh001&from=2024-01-01&to=2024-01-31
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "wo001",
      "orderNumber": "OT-2024-0145",
      "status": "IN_PROGRESS",
      "customer": {
        "id": "cus001",
        "firstName": "Roberto",
        "lastName": "López",
        "phone": "+52 55 1111 2222"
      },
      "vehicle": {
        "id": "veh001",
        "make": "Toyota",
        "model": "Camry",
        "year": 2020,
        "licensePlate": "ABC-123-D"
      },
      "receivedAt": "2024-01-15T09:00:00Z",
      "estimatedDeliveryAt": "2024-01-16T18:00:00Z",
      "mileageIn": 45230,
      "laborSubtotal": 1200.00,
      "partsSubtotal": 850.00,
      "subtotal": 2050.00,
      "tax": 328.00,
      "total": 2378.00,
      "amountPaid": 0.00,
      "balance": 2378.00,
      "createdBy": {
        "id": "usr002",
        "firstName": "María",
        "lastName": "González"
      },
      "createdAt": "2024-01-15T09:00:00Z"
    }
  ],
  "meta": {
    "total": 45,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

### 7.2 Obtener Orden de Trabajo por ID

**Endpoint:**
```
GET /work-orders/:id
```

**Response:** `200 OK`
```json
{
  "id": "wo001",
  "orderNumber": "OT-2024-0145",
  "status": "IN_PROGRESS",
  "customer": {
    "id": "cus001",
    "firstName": "Roberto",
    "lastName": "López",
    "email": "roberto.lopez@email.com",
    "phone": "+52 55 1111 2222"
  },
  "vehicle": {
    "id": "veh001",
    "make": "Toyota",
    "model": "Camry",
    "year": 2020,
    "color": "Gris",
    "licensePlate": "ABC-123-D",
    "vin": "1HGBH41JXMN109186"
  },
  "receivedAt": "2024-01-15T09:00:00Z",
  "estimatedDeliveryAt": "2024-01-16T18:00:00Z",
  "mileageIn": 45230,
  "description": "Cliente reporta ruido en frenos y cambio de aceite preventivo",
  "diagnosisNotes": "Se detectó desgaste en pastillas delanteras. Disco izquierdo con rayado superficial.",
  "internalNotes": "Cliente VIP - prioridad",
  "customerNotes": "Trabajo autorizado. Llamar antes de entregar.",
  "laborLines": [
    {
      "id": "wol001",
      "service": {
        "id": "srv001",
        "code": "SRV-001",
        "name": "Cambio de aceite"
      },
      "assignedTo": {
        "id": "usr001",
        "firstName": "Carlos",
        "lastName": "Martínez"
      },
      "quantity": 1,
      "unitPrice": 350.00,
      "subtotal": 350.00,
      "actualHours": 0.5
    },
    {
      "id": "wol002",
      "service": {
        "id": "srv003",
        "code": "SRV-003",
        "name": "Cambio de frenos"
      },
      "assignedTo": {
        "id": "usr001",
        "firstName": "Carlos",
        "lastName": "Martínez"
      },
      "quantity": 1,
      "unitPrice": 850.00,
      "subtotal": 850.00,
      "actualHours": 1.5
    }
  ],
  "partLines": [
    {
      "id": "wop001",
      "product": {
        "id": "prd001",
        "code": "FIL-001",
        "name": "Filtro de aceite Toyota"
      },
      "quantity": 1,
      "unitPrice": 150.00,
      "cost": 85.00,
      "subtotal": 150.00
    },
    {
      "id": "wop002",
      "product": {
        "id": "prd050",
        "code": "FRE-002",
        "name": "Pastillas de freno delanteras"
      },
      "quantity": 1,
      "unitPrice": 700.00,
      "cost": 420.00,
      "subtotal": 700.00
    }
  ],
  "laborSubtotal": 1200.00,
  "partsSubtotal": 850.00,
  "subtotal": 2050.00,
  "tax": 328.00,
  "discount": 0.00,
  "total": 2378.00,
  "amountPaid": 0.00,
  "balance": 2378.00,
  "payments": [],
  "attachments": [
    {
      "url": "https://cdn.example.com/wo001/brake-before.jpg",
      "type": "image",
      "description": "Estado de frenos antes"
    }
  ],
  "createdBy": {
    "id": "usr002",
    "firstName": "María",
    "lastName": "González"
  },
  "createdAt": "2024-01-15T09:00:00Z",
  "updatedAt": "2024-01-15T14:30:00Z"
}
```

---

### 7.3 Crear Orden de Trabajo

**Endpoint:**
```
POST /work-orders
```

**Body:**
```json
{
  "customerId": "cus001",
  "vehicleId": "veh001",
  "mileageIn": 45230,
  "estimatedDeliveryAt": "2024-01-16T18:00:00Z",
  "description": "Cambio de aceite y revisión general",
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

**Response:** `201 Created`
```json
{
  "id": "wo150",
  "orderNumber": "OT-2024-0150",
  "status": "RECEIVED",
  "total": 580.00,
  "createdAt": "2024-01-20T10:30:00Z"
}
```

---

### 7.4 Actualizar Orden de Trabajo

**Endpoint:**
```
PATCH /work-orders/:id
```

**Body:**
```json
{
  "status": "IN_PROGRESS",
  "diagnosisNotes": "Se detectó fuga menor en tapa de aceite",
  "estimatedDeliveryAt": "2024-01-17T12:00:00Z"
}
```

**Response:** `200 OK`

---

### 7.5 Agregar Línea de Mano de Obra

**Endpoint:**
```
POST /work-orders/:id/labor-lines
```

**Body:**
```json
{
  "serviceId": "srv003",
  "assignedToId": "usr001",
  "quantity": 1,
  "unitPrice": 850.00,
  "description": "Cambio de frenos autorizado por cliente"
}
```

**Response:** `201 Created`

---

### 7.6 Agregar Línea de Refacción

**Endpoint:**
```
POST /work-orders/:id/part-lines
```

**Body:**
```json
{
  "productId": "prd050",
  "quantity": 1,
  "unitPrice": 700.00
}
```

**Response:** `201 Created`

---

### 7.7 Cerrar/Completar Orden de Trabajo

**Endpoint:**
```
POST /work-orders/:id/complete
```

**Body:**
```json
{
  "mileageOut": 45250,
  "customerNotes": "Vehículo listo para recoger. Favor de revisar nuevo presupuesto para próxima visita."
}
```

**Response:** `200 OK`
```json
{
  "id": "wo001",
  "orderNumber": "OT-2024-0145",
  "status": "COMPLETED",
  "completedAt": "2024-01-16T16:45:00Z",
  "total": 2378.00,
  "commissionsGenerated": 3
}
```

**Nota:** Al completar una OT, se dispara automáticamente el cálculo de comisiones.

---

### 7.8 Entregar Orden de Trabajo

**Endpoint:**
```
POST /work-orders/:id/deliver
```

**Response:** `200 OK`
```json
{
  "id": "wo001",
  "status": "DELIVERED",
  "deliveredAt": "2024-01-16T18:00:00Z"
}
```

---

## 8. CITAS

### 8.1 Listar Citas

**Endpoint:**
```
GET /appointments
```

**Query Params:**
```
?from=2024-01-20&to=2024-01-27&status=CONFIRMED&branchId=brn123
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "apt001",
      "customer": {
        "id": "cus001",
        "firstName": "Roberto",
        "lastName": "López",
        "phone": "+52 55 1111 2222"
      },
      "vehicle": {
        "id": "veh001",
        "make": "Toyota",
        "model": "Camry",
        "licensePlate": "ABC-123-D"
      },
      "scheduledAt": "2024-01-22T10:00:00Z",
      "duration": 120,
      "serviceType": "Mantenimiento preventivo",
      "assignedTo": {
        "id": "usr001",
        "firstName": "Carlos",
        "lastName": "Martínez"
      },
      "status": "CONFIRMED",
      "createdAt": "2024-01-15T14:00:00Z"
    }
  ],
  "meta": {
    "total": 12,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

---

### 8.2 Crear Cita

**Endpoint:**
```
POST /appointments
```

**Body:**
```json
{
  "customerId": "cus001",
  "vehicleId": "veh001",
  "scheduledAt": "2024-01-25T14:00:00Z",
  "duration": 90,
  "serviceType": "Diagnóstico de suspensión",
  "assignedToId": "usr001",
  "notes": "Cliente reporta ruido al pasar topes"
}
```

**Response:** `201 Created`

---

### 8.3 Actualizar Estado de Cita

**Endpoint:**
```
PATCH /appointments/:id
```

**Body:**
```json
{
  "status": "IN_PROGRESS"
}
```

**Response:** `200 OK`

---

### 8.4 Convertir Cita en Orden de Trabajo

**Endpoint:**
```
POST /appointments/:id/convert-to-work-order
```

**Body:**
```json
{
  "mileageIn": 45230,
  "description": "Diagnóstico de suspensión - cita programada",
  "laborLines": [
    {
      "serviceId": "srv004",
      "assignedToId": "usr001",
      "quantity": 1,
      "unitPrice": 450.00
    }
  ]
}
```

**Response:** `201 Created`
```json
{
  "appointment": {
    "id": "apt001",
    "status": "COMPLETED"
  },
  "workOrder": {
    "id": "wo151",
    "orderNumber": "OT-2024-0151",
    "status": "RECEIVED"
  }
}
```

---

## 9. COMISIONES

### 9.1 Dashboard de Comisiones del Usuario (Resumen)

**Endpoint:**
```
GET /me/commissions/summary
```

**Query Params:**
```
?from=2024-01-01&to=2024-01-31
```

**Response:** `200 OK`
```json
{
  "period": {
    "from": "2024-01-01T00:00:00Z",
    "to": "2024-01-31T23:59:59Z"
  },
  "summary": {
    "totalCommissions": 12450.00,
    "totalLaborAmount": 62250.00,
    "averagePercentage": 20.00,
    "workOrdersCount": 28,
    "averageTicket": 2223.21
  },
  "byStatus": {
    "PENDING": {
      "count": 5,
      "amount": 1800.00
    },
    "APPROVED": {
      "count": 15,
      "amount": 6200.00
    },
    "PAID": {
      "count": 8,
      "amount": 4450.00
    }
  },
  "byPeriod": [
    {
      "date": "2024-01-01",
      "commissions": 850.00,
      "laborAmount": 4250.00,
      "count": 2
    },
    {
      "date": "2024-01-02",
      "commissions": 1200.00,
      "laborAmount": 6000.00,
      "count": 3
    }
    // ... resto de días
  ]
}
```

---

### 9.2 Detalle de Comisiones del Usuario

**Endpoint:**
```
GET /me/commissions/details
```

**Query Params:**
```
?from=2024-01-01&to=2024-01-31&status=APPROVED&page=1&limit=20
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "com001",
      "workOrder": {
        "id": "wo001",
        "orderNumber": "OT-2024-0145",
        "customer": {
          "firstName": "Roberto",
          "lastName": "López"
        },
        "vehicle": {
          "make": "Toyota",
          "model": "Camry"
        },
        "completedAt": "2024-01-16T16:45:00Z"
      },
      "laborAmount": 1200.00,
      "percentageApplied": 20.00,
      "commissionAmount": 240.00,
      "status": "APPROVED",
      "generatedAt": "2024-01-16T16:45:00Z",
      "approvedAt": "2024-01-17T09:00:00Z"
    },
    {
      "id": "com002",
      "workOrder": {
        "id": "wo008",
        "orderNumber": "OT-2024-0152",
        "customer": {
          "firstName": "Ana",
          "lastName": "Ramírez"
        },
        "vehicle": {
          "make": "Ford",
          "model": "Focus"
        },
        "completedAt": "2024-01-18T14:30:00Z"
      },
      "laborAmount": 850.00,
      "percentageApplied": 20.00,
      "commissionAmount": 170.00,
      "status": "PAID",
      "generatedAt": "2024-01-18T14:30:00Z",
      "approvedAt": "2024-01-19T10:00:00Z",
      "paidAt": "2024-01-20T08:00:00Z"
    }
  ],
  "meta": {
    "total": 28,
    "page": 1,
    "limit": 20,
    "totalPages": 2
  }
}
```

---

### 9.3 Resumen de Comisiones para Admin del Taller

**Endpoint:**
```
GET /admin/commissions/summary
```

**Query Params:**
```
?from=2024-01-01&to=2024-01-31&userId=usr001&status=PENDING
```

**Response:** `200 OK`
```json
{
  "period": {
    "from": "2024-01-01T00:00:00Z",
    "to": "2024-01-31T23:59:59Z"
  },
  "summary": {
    "totalCommissions": 45600.00,
    "totalLaborAmount": 228000.00,
    "workOrdersCount": 87,
    "usersCount": 5
  },
  "byUser": [
    {
      "user": {
        "id": "usr001",
        "firstName": "Carlos",
        "lastName": "Martínez",
        "tenantRole": "MECHANIC"
      },
      "totalCommissions": 18500.00,
      "totalLaborAmount": 92500.00,
      "averagePercentage": 20.00,
      "workOrdersCount": 35
    },
    {
      "user": {
        "id": "usr002",
        "firstName": "María",
        "lastName": "González",
        "tenantRole": "SERVICE_ADVISOR"
      },
      "totalCommissions": 11400.00,
      "totalLaborAmount": 228000.00,
      "averagePercentage": 5.00,
      "workOrdersCount": 87
    }
  ],
  "byStatus": {
    "PENDING": {
      "count": 12,
      "amount": 5400.00
    },
    "APPROVED": {
      "count": 45,
      "amount": 22800.00
    },
    "PAID": {
      "count": 30,
      "amount": 17400.00
    }
  }
}
```

---

### 9.4 Aprobar Comisiones

**Endpoint:**
```
POST /admin/commissions/approve
```

**Body:**
```json
{
  "commissionIds": ["com001", "com002", "com003"],
  "notes": "Comisiones de la semana 3 - Enero 2024"
}
```

**Response:** `200 OK`
```json
{
  "approved": 3,
  "totalAmount": 850.00
}
```

---

### 9.5 Marcar Comisiones como Pagadas

**Endpoint:**
```
POST /admin/commissions/mark-paid
```

**Body:**
```json
{
  "commissionIds": ["com001", "com002"],
  "paidAt": "2024-01-20T08:00:00Z",
  "notes": "Pago vía transferencia - Ref: 123456"
}
```

**Response:** `200 OK`
```json
{
  "paid": 2,
  "totalAmount": 410.00
}
```

---

## 10. REGLAS DE COMISIÓN

### 10.1 Listar Reglas de Comisión

**Endpoint:**
```
GET /admin/commission-rules
```

**Query Params:**
```
?userId=usr001&role=MECHANIC&isActive=true
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "rule001",
      "role": "MECHANIC",
      "serviceId": null,
      "userId": null,
      "percentage": 20.00,
      "priority": 1,
      "validFrom": "2024-01-01T00:00:00Z",
      "validTo": null,
      "isActive": true,
      "createdAt": "2023-12-01T10:00:00Z"
    },
    {
      "id": "rule002",
      "role": null,
      "serviceId": "srv005",
      "service": {
        "code": "SRV-005",
        "name": "Reparación general"
      },
      "userId": "usr001",
      "user": {
        "firstName": "Carlos",
        "lastName": "Martínez"
      },
      "percentage": 25.00,
      "priority": 10,
      "validFrom": "2024-01-01T00:00:00Z",
      "validTo": "2024-12-31T23:59:59Z",
      "isActive": true
    }
  ],
  "meta": {
    "total": 8,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

---

### 10.2 Crear Regla de Comisión

**Endpoint:**
```
POST /admin/commission-rules
```

**Body:**
```json
{
  "role": "MECHANIC",
  "percentage": 20.00,
  "priority": 1,
  "validFrom": "2024-01-01T00:00:00Z"
}
```

**Response:** `201 Created`

---

## 11. PAGOS

### 11.1 Registrar Pago

**Endpoint:**
```
POST /payments
```

**Body:**
```json
{
  "workOrderId": "wo001",
  "amount": 2378.00,
  "method": "CARD",
  "reference": "AUTH-123456",
  "notes": "Pago completo con tarjeta Visa"
}
```

**Response:** `201 Created`
```json
{
  "id": "pay001",
  "workOrderId": "wo001",
  "amount": 2378.00,
  "method": "CARD",
  "paidAt": "2024-01-16T18:15:00Z",
  "workOrder": {
    "orderNumber": "OT-2024-0145",
    "total": 2378.00,
    "amountPaid": 2378.00,
    "balance": 0.00
  }
}
```

---

### 11.2 Listar Pagos

**Endpoint:**
```
GET /payments
```

**Query Params:**
```
?workOrderId=wo001&from=2024-01-01&to=2024-01-31&method=CARD
```

**Response:** `200 OK`

---

## 12. REPORTES

### 12.1 Reporte de Ingresos

**Endpoint:**
```
GET /admin/reports/revenue
```

**Query Params:**
```
?from=2024-01-01&to=2024-01-31&branchId=brn123&groupBy=day
```

**Response:** `200 OK`
```json
{
  "period": {
    "from": "2024-01-01T00:00:00Z",
    "to": "2024-01-31T23:59:59Z"
  },
  "summary": {
    "totalRevenue": 125600.00,
    "laborRevenue": 75360.00,
    "partsRevenue": 50240.00,
    "workOrdersCount": 87,
    "averageTicket": 1444.83
  },
  "byPeriod": [
    {
      "date": "2024-01-01",
      "revenue": 4250.00,
      "laborRevenue": 2550.00,
      "partsRevenue": 1700.00,
      "count": 2
    }
    // ... resto de días
  ]
}
```

---

### 12.2 Reporte de Servicios Más Solicitados

**Endpoint:**
```
GET /admin/reports/top-services
```

**Query Params:**
```
?from=2024-01-01&to=2024-01-31&limit=10
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "service": {
        "id": "srv001",
        "code": "SRV-001",
        "name": "Cambio de aceite"
      },
      "count": 45,
      "totalRevenue": 15750.00,
      "averagePrice": 350.00
    },
    {
      "service": {
        "id": "srv002",
        "code": "SRV-002",
        "name": "Alineación y balanceo"
      },
      "count": 28,
      "totalRevenue": 16800.00,
      "averagePrice": 600.00
    }
  ]
}
```

---

### 12.3 Reporte de Rendimiento por Mecánico

**Endpoint:**
```
GET /admin/reports/mechanics-performance
```

**Query Params:**
```
?from=2024-01-01&to=2024-01-31
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "user": {
        "id": "usr001",
        "firstName": "Carlos",
        "lastName": "Martínez",
        "tenantRole": "MECHANIC"
      },
      "workOrdersCount": 35,
      "laborRevenue": 92500.00,
      "commissions": 18500.00,
      "averageTicket": 2642.86,
      "hoursWorked": 178.5
    }
  ]
}
```

---

### 12.4 Reporte de Inventario

**Endpoint:**
```
GET /admin/reports/inventory
```

**Query Params:**
```
?lowStock=true&category=Filtros
```

**Response:** `200 OK`
```json
{
  "summary": {
    "totalProducts": 150,
    "totalValue": 125000.00,
    "lowStockCount": 12,
    "outOfStockCount": 3
  },
  "lowStock": [
    {
      "product": {
        "id": "prd001",
        "code": "FIL-001",
        "name": "Filtro de aceite Toyota",
        "category": "Filtros"
      },
      "stock": 8,
      "minStock": 10,
      "status": "LOW_STOCK"
    }
  ]
}
```

---

## 13. TENANTS (Solo Super-Admin)

### 13.1 Listar Todos los Tenants

**Endpoint:**
```
GET /super-admin/tenants
```

**Headers:**
```
Authorization: Bearer <super_admin_token>
```

**Query Params:**
```
?status=ACTIVE&plan=PROFESSIONAL&page=1&limit=20
```

**Response:** `200 OK`
```json
{
  "data": [
    {
      "id": "clt001",
      "businessName": "Taller Automotriz Express",
      "email": "contacto@express-taller.com",
      "status": "ACTIVE",
      "plan": "PROFESSIONAL",
      "createdAt": "2024-01-15T10:30:00Z",
      "_count": {
        "users": 12,
        "workOrders": 87,
        "customers": 245
      },
      "metrics": {
        "monthlyRevenue": 125600.00,
        "activeUsers": 10
      }
    }
  ],
  "meta": {
    "total": 45,
    "page": 1,
    "limit": 20,
    "totalPages": 3
  }
}
```

---

### 13.2 Suspender Tenant

**Endpoint:**
```
PATCH /super-admin/tenants/:id/suspend
```

**Body:**
```json
{
  "reason": "Falta de pago - Factura vencida desde hace 30 días"
}
```

**Response:** `200 OK`

---

### 13.3 Estadísticas Globales de la Plataforma

**Endpoint:**
```
GET /super-admin/platform-stats
```

**Response:** `200 OK`
```json
{
  "tenants": {
    "total": 45,
    "active": 38,
    "trial": 5,
    "suspended": 2
  },
  "users": {
    "total": 523,
    "active": 487
  },
  "workOrders": {
    "thisMonth": 3450,
    "lastMonth": 3120,
    "growth": 10.58
  },
  "revenue": {
    "thisMonth": 450000.00,
    "lastMonth": 398000.00,
    "growth": 13.07
  },
  "byPlan": {
    "BASIC": 20,
    "PROFESSIONAL": 18,
    "ENTERPRISE": 7
  }
}
```

---

## Manejo de Errores

Todas las respuestas de error siguen este formato:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Email must be a valid email address"
      },
      {
        "field": "password",
        "message": "Password must be at least 8 characters"
      }
    ]
  }
}
```

### Códigos de Error Comunes

- `UNAUTHORIZED` - Token inválido o expirado
- `FORBIDDEN` - Sin permisos para el recurso
- `VALIDATION_ERROR` - Datos de entrada inválidos
- `NOT_FOUND` - Recurso no encontrado
- `CONFLICT` - Conflicto (ej: email duplicado)
- `TENANT_SUSPENDED` - Tenant suspendido
- `RATE_LIMIT_EXCEEDED` - Demasiadas peticiones

---

## Rate Limiting

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705747200
```

- **Anónimo**: 20 req/min
- **Autenticado**: 100 req/min
- **Admin**: 200 req/min

---

## Siguiente: Lógica de Comisiones con Ejemplos

En el siguiente documento (`COMMISSIONS.md`) encontrarás:
- Explicación detallada del cálculo de comisiones
- Ejemplos numéricos paso a paso
- Casos edge y cómo se manejan
- Código de implementación
