# 🚀 Deploy en 5 Minutos desde tu iPhone

Esta guía te permitirá tener el sistema corriendo en internet en ~5-10 minutos.

## 📱 Opción A: Deploy Automático con Vercel + Railway (RECOMENDADO)

### Paso 1: Deploy del Frontend (2 minutos)

1. **Abre en tu iPhone:** https://vercel.com/signup
2. **Inicia sesión con GitHub** (usa tu cuenta de GitHub)
3. **Import Git Repository:**
   - Click en "Add New..." → "Project"
   - Selecciona tu repositorio: `Afoequiz/practice`
   - Branch: `claude/saas-mechanic-workshop-013DJPwkRe8vR1uMP1oGLrDN`
   - Root Directory: `frontend`
4. **Configure Project:**
   - Framework Preset: Next.js
   - Build Command: `npm run build`
   - Output Directory: `.next`
5. **Environment Variables** (agregar estas):
   ```
   NEXT_PUBLIC_API_URL=https://TU-APP.up.railway.app/api
   NEXT_PUBLIC_APP_URL=https://TU-APP.vercel.app
   NEXT_PUBLIC_APP_NAME=Taller Mecánico SaaS
   ```
   ⚠️ Por ahora pon un placeholder en API_URL, lo actualizarás después
6. **Click "Deploy"** ✅

🎉 Tu frontend estará en: `https://mechanic-workshop-XXXXX.vercel.app`

---

### Paso 2: Deploy del Backend + Database (3 minutos)

1. **Abre en tu iPhone:** https://railway.app/
2. **Inicia sesión con GitHub**
3. **New Project:**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Selecciona: `Afoequiz/practice`
   - Branch: `claude/saas-mechanic-workshop-013DJPwkRe8vR1uMP1oGLrDN`
4. **Add PostgreSQL Database:**
   - Click "New" → "Database" → "Add PostgreSQL"
   - Railway creará automáticamente una DB y la conectará
5. **Configure el servicio:**
   - Root Directory: `backend`
   - Build Command: `npm install && npx prisma generate && npm run build`
   - Start Command: `npx prisma migrate deploy && npm run start:prod`
6. **Environment Variables** (Railway detecta automáticamente DATABASE_URL):
   ```
   NODE_ENV=production
   PORT=3000
   JWT_SECRET=change-this-super-secret-key-in-production-12345
   JWT_EXPIRES_IN=15m
   JWT_REFRESH_SECRET=change-this-refresh-secret-key-67890
   JWT_REFRESH_EXPIRES_IN=7d
   CORS_ORIGIN=https://mechanic-workshop-XXXXX.vercel.app
   ```
   ⚠️ Actualiza CORS_ORIGIN con tu URL de Vercel del Paso 1
7. **Generate Domain:**
   - En Settings → "Generate Domain"
   - Te dará algo como: `mechanic-api.up.railway.app`
8. **Deploy** ✅

🎉 Tu API estará en: `https://mechanic-api-XXXXX.up.railway.app`

---

### Paso 3: Actualizar URLs (1 minuto)

1. **Vuelve a Vercel** (tu proyecto frontend)
2. **Settings → Environment Variables**
3. **Actualiza** `NEXT_PUBLIC_API_URL` con tu URL de Railway:
   ```
   NEXT_PUBLIC_API_URL=https://mechanic-api-XXXXX.up.railway.app/api
   ```
4. **Redeploy** (click en "Redeploy" en el último deployment)

---

### Paso 4: Seed de Datos Iniciales (1 minuto)

Para tener datos de prueba:

1. **Ve a Railway → Tu proyecto backend**
2. **Click en la terminal** (ícono de ">_")
3. **Ejecuta:**
   ```bash
   npx prisma db seed
   ```

Esto creará:
- Super admin: `admin@saas-platform.com` / `SuperSecure123!`
- Taller demo: `admin@demo-taller.com` / `Demo123!`
- Mecánico: `mecanico@demo-taller.com` / `Demo123!`

---

## ✅ ¡Listo! Abre en tu iPhone

**Frontend:** `https://mechanic-workshop-XXXXX.vercel.app`

**API Health Check:** `https://mechanic-api-XXXXX.up.railway.app/health`

**Login con:**
- Email: `admin@demo-taller.com`
- Password: `Demo123!`

---

## 📱 Opción B: Deploy Todo con Railway (Más Simple)

Si prefieres todo en un solo lugar:

1. **Railway.app** → New Project → Deploy from GitHub
2. **Agrega PostgreSQL** (New → Database → PostgreSQL)
3. **Despliega Backend** (root: `backend`)
4. **Despliega Frontend** (New Service → root: `frontend`)
5. **Configura variables** según arriba

Railway te da URLs para ambos servicios.

---

## 🆘 ¿Problemas?

### Error: "Build failed"
- Verifica que seleccionaste la rama correcta
- Verifica que el Root Directory es correcto (`frontend` o `backend`)

### Error: "Database connection failed"
- En Railway, asegúrate de que DATABASE_URL está conectada automáticamente
- Espera 1-2 minutos después del primer deploy

### Frontend carga pero API da error
- Verifica que actualizaste NEXT_PUBLIC_API_URL en Vercel
- Verifica que CORS_ORIGIN en Railway tiene tu URL de Vercel
- Haz redeploy después de cambiar variables

### No puedo hacer seed
- Primero asegúrate de que el backend está corriendo
- Ejecuta: `npx prisma migrate deploy` primero
- Luego: `npx prisma db seed`

---

## 🎯 URLs Importantes

Después del deploy tendrás:

```
Frontend: https://[tu-proyecto].vercel.app
Backend:  https://[tu-proyecto].up.railway.app
API Docs: https://[tu-proyecto].up.railway.app/api/docs
Health:   https://[tu-proyecto].up.railway.app/health
```

---

## 💡 Siguiente Paso

Una vez que esté corriendo, podrás:
1. ✅ Hacer login desde tu iPhone
2. ✅ Ver el dashboard de comisiones
3. ✅ Crear órdenes de trabajo
4. ✅ Ver cómo se calculan las comisiones automáticamente

**¡Disfruta tu app!** 🚀📱
