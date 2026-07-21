# Gestión comercial

Sistema de gestión para una distribuidora de vinos: catálogo, compras, ventas, stock, clientes, proveedores, notas de crédito, **caja** (cobranzas, pagos y liquidez) y panel de control.

## Stack tecnológico

| Capa          | Tecnología                            |
| ------------- | ------------------------------------- |
| Frontend      | React + TypeScript + Vite + Bootstrap |
| Backend       | NestJS + TypeScript                   |
| Base de datos | PostgreSQL                            |
| ORM           | Prisma                                |

## Módulos implementados

| Módulo               | Ruta | Descripción breve |
| -------------------- | ---- | ----------------- |
| **Dashboard**        | `/` | KPIs financieros y operativos, márgenes (real y catálogo), gráficos e histórico mensual |
| **Productos**        | `/productos` | Catálogo de vinos (línea, presentación, categoría, bodega/proveedor). Precios de referencia **c/IVA** |
| **Clientes**         | `/clientes` | Maestro y cuenta corriente |
| **Proveedores**      | `/proveedores` | Maestro de proveedores y bodegas, crédito NC (s/IVA), cuenta corriente y pagos |
| **Compras**          | `/compras` | Flujo borrador → solicitada → recibida; mercadería y envases; crédito del proveedor |
| **Notas de crédito** | `/notas-credito` | NC de envases (operativas), metas y mailing (estructura preparada) |
| **Ventas**           | `/ventas` | Salida de mercadería, envases vendidos/recibidos, contado o cuenta corriente |
| **Stock**            | `/stock` | Stock actual y movimientos por producto/ubicación (solo mercadería en pantalla) |
| **Caja**             | `/caja` | Liquidez mensual, cobranzas y pagos por período, reparto semanal de ganancias |
| **Usuarios**         | `/usuarios` | Gestión de accesos (solo `ADMIN` o `DEV`) |
| **Desarrollador**    | `/desarrollador` | Herramientas avanzadas (solo `DEV`): usuarios, registro de actividad y reset transaccional |
| **Alertas (email)**  | — | Emails instantáneos (ventas, compras, NC, stock) + resumen semanal y cheques vía Gmail |

La ruta `/cobranzas` redirige a `/caja/cobranzas`.

### Caja (`/caja`)

| Pestaña | Contenido |
| ------- | --------- |
| **Resumen** | Cobros y pagos del mes (fecha efectiva), ganancia líquida, movimientos y reparto semanal manual |
| **Cobranzas** | Filtro por período y cliente; registro de cobros (misma API que cobranzas) |
| **Pagos** | Filtro por período y proveedor; registro de pagos a proveedores |

**Fecha efectiva** (liquidez): efectivo/transferencia usa la fecha del documento; cheques usan `fechaCobroCheque`. La cuenta corriente de clientes y proveedores sigue usando la fecha contable del movimiento.

**Reparto semanal:** período ISO (lunes–domingo), destinos vendedor / empresa / propietario, basado en ganancia bruta de la semana. Crear o eliminar líneas solo `ADMIN`.

Detalle en [`docs/business-rules.md`](docs/business-rules.md) (sección 8.1).

Las reglas de negocio detalladas están en [`docs/business-rules.md`](docs/business-rules.md).

## Indicadores del dashboard

El panel en `/` usa un selector de **mes/año**. Los montos pueden mostrarse **con IVA (c/IVA)** o **sin IVA (s/IVA)** según el indicador; eso aparece en la etiqueta de cada tarjeta. Los precios de catálogo y totales facturados suelen ser c/IVA; ganancia bruta, CPV y valor de stock usan base s/IVA.

El histórico de 12 meses combina snapshots persistidos (`ResumenMensual`) con el mes actual en vivo. El backend programa un cierre automático del mes anterior (día 1 a las 05:00) y también puede generar el snapshot al iniciar si falta el del mes previo.

Reglas de cálculo detalladas: [`docs/business-rules.md`](docs/business-rules.md) (sección 9).

### Indicadores principales

| Indicador | Qué mide | Base IVA | Cálculo / notas |
| --------- | -------- | -------- | ---------------- |
| **Ventas del mes** | Total facturado en ventas del período | c/IVA | Σ `venta.total`. Incluye ticket promedio y variación vs mes anterior. |
| **Ganancia bruta del mes** | Rentabilidad real de mercadería vendida | s/IVA | Ventas netas de mercadería − CPV. Modal con desglose. |
| **Cobrado en el mes** | Dinero efectivamente cobrado en el período | c/IVA | Cobranzas por **fecha efectiva** (cheques: `fechaCobroCheque`). |
| **Cuentas por cobrar** | Deuda total de clientes | c/IVA | Σ saldos positivos de `cliente.saldoCuentaCorriente`. Muestra vencido si aplica. |

**Ventas netas de mercadería (s/IVA):** parte del subtotal de cada venta asignada a líneas `MERCADERIA`, con descuentos/créditos de cabecera prorrateados. No incluye envases vendidos como ingreso de margen.

**CPV (costo de productos vendidos):** Σ (cantidad vendida × costo unitario vigente a la fecha de venta). El costo sale del historial de compras `RECIBIDA` (con prorrateo de descuentos de cabecera); si no hay historial, usa `precioCompra` del catálogo convertido a s/IVA. Solo líneas `MERCADERIA`.

### Márgenes

Dos indicadores relacionados que **no deben compararse como el mismo porcentaje**.

#### Margen bruto del mes

- **Qué mide:** rentabilidad **real** del período.
- **Fórmula (margen sobre ventas):**

  ```
  Ganancia bruta = Ventas netas de mercadería − CPV
  Margen bruto % = (Ganancia bruta ÷ Ventas netas de mercadería) × 100
  ```

- Responde: *¿qué parte de lo que facturé en mercadería queda como ganancia?*

#### Relación compra–venta (catálogo)

- **Qué mide:** margen **teórico** por producto según precios del catálogo.
- **Fórmula (margen sobre costo / markup):**

  ```
  Margen % = (Precio de venta − Precio de compra) ÷ Precio de compra × 100
  Promedio = media simple de productos activos con compra > 0
  ```

- Precios **c/IVA**. **No depende del mes** ni de ventas reales.
- El modal permite **simular** descuentos % en compra y venta (solo visualización).

#### Por qué los porcentajes no coinciden

Aunque una compra y una venta sean 1:1 (mismo producto, mismo stock, sin descuento al comercio), la **ganancia en pesos** puede alinearse, pero el **porcentaje cambia** porque el denominador es distinto:

| Indicador | Denominador |
| --------- | ----------- |
| Relación compra–venta | Precio de compra |
| Margen bruto del mes | Ventas netas de mercadería |

**Conversión genérica** (mismos precios unitarios, sin otras distorsiones):

```
Margen sobre ventas ≈ Margen sobre costo ÷ (100 + Margen sobre costo) × 100
```

**Ejemplo:** relación compra–venta simulada **31,7 %** sobre costo → margen bruto del mes esperable **≈ 24,1 %** sobre ventas (`31,7 ÷ 131,7`), no 31,7 %.

Pueden sumarse pequeñas diferencias por envases en la venta, redondeos, promedio del catálogo vs un solo producto vendido, o si el descuento de compra en la simulación no coincide exactamente con el de la compra real.

### Compras y proveedores

| Indicador | Qué mide | Base IVA | Cálculo / notas |
| --------- | -------- | -------- | ---------------- |
| **Compras del mes** | Compras recibidas en el período | c/IVA | Σ `compra.total` con `fechaRecepcion` en el mes. |
| **Cuentas por pagar** | Deuda total con proveedores | c/IVA | Σ saldos positivos de `proveedor.saldoCuentaCorriente`. |
| **Crédito proveedores** | Saldo NC disponible para compras | s/IVA | Σ `proveedor.credito` de proveedores activos con crédito > 0. |
| **Crédito aplicado** | NC usada en compras del mes | s/IVA | Σ `compra.creditoAplicado` de compras recibidas en el período. |
| **NC confirmadas** | Notas de crédito confirmadas en el mes | s/IVA (subtotal) | Cantidad y subtotal de NC confirmadas en el período. |

### Operaciones

| Indicador | Qué mide | Base IVA | Cálculo / notas |
| --------- | -------- | -------- | ---------------- |
| **Valor stock** | Inventario valorizado | s/IVA | Stock actual × costo promedio por producto (misma lógica de costo que el CPV). |
| **Rotación de stock** | Velocidad de venta del inventario | — | CPV del período ÷ inventario promedio. Inventario promedio = (valor al inicio + valor al cierre) / 2. Niveles configurables con `DASHBOARD_STOCK_ROTATION_HIGH` / `LOW`. |
| **Productos con bajo stock** | Alertas de reposición | — | Productos con cantidad &lt; umbral (`DASHBOARD_STOCK_UMBRAL`, default 12) en alguna ubicación. |
| **Clientes morosos** | Clientes con deuda vencida | c/IVA (saldo) | Ventas en cuenta corriente pendientes/parciales con antigüedad &gt; `DASHBOARD_DIAS_CREDITO` (default 30 días). |
| **Ventas del mes** (operaciones) | Cantidad de pedidos | — | Número de ventas del período (listado en modal). Distinto del monto en “Ventas del mes” principal. |

### Gráficos

| Gráfico | Contenido |
| ------- | --------- |
| **Histórico mensual** | Últimos 12 meses: ventas (c/IVA), ganancia bruta (s/IVA), cuentas por cobrar (c/IVA). Meses cerrados en `ResumenMensual`; mes actual en vivo. |
| **Ventas por día** | Monto vendido (c/IVA), acumulado y cantidad de pedidos. |
| **Compras por día** | Compras recibidas (c/IVA) por día. |
| **Ventas vs compras** | Comparación diaria ventas (c/IVA) vs compras (c/IVA). |
| **Cobrado vs facturado** | Cobranzas del mes (c/IVA) vs total vendido (c/IVA). |
| **Top 10 productos** | Ranking por unidades o monto (s/IVA). |
| **Ventas por categoría** | Distribución del monto vendido (s/IVA). |
| **Ventas por ubicación** | Participación por depósito (c/IVA). |
| **Ventas por forma de pago** | Contado vs cuenta corriente (c/IVA). |
| **Top proveedores** | Monto comprado en el mes (c/IVA). |
| **Valor de stock por ubicación** | Participación del inventario por depósito (s/IVA). |

### Variables de entorno del dashboard

| Variable | Uso | Default |
| -------- | --- | ------- |
| `DASHBOARD_DIAS_CREDITO` | Días para morosidad / vencimiento | `30` |
| `DASHBOARD_STOCK_UMBRAL` | Umbral de stock bajo | `12` |
| `DASHBOARD_STOCK_ROTATION_HIGH` | Rotación “alta” | `0.67` |
| `DASHBOARD_STOCK_ROTATION_LOW` | Rotación “baja” | `0.25` |

## Registro de actividad (logger)

Auditoría **append-only** de la plataforma: registra quién hizo qué y cuándo. Solo el rol `DEV` puede consultarlo desde `/desarrollador` → pestaña **Actividad**.

| Aspecto | Detalle |
| ------- | ------- |
| Escritura | El backend registra cada operación relevante (login/logout, altas, modificaciones, bajas, confirmaciones, anulaciones, cobros, pagos, reset, etc.) |
| Lectura | `GET /api/dev/actividad` con paginación y filtros (fecha, usuario, entidad, acción, búsqueda) — solo `DEV` |
| Datos | Fecha `dd/mm/aaaa` y hora `HH:mm` (zona `America/Montevideo`); nombre del usuario denormalizado al momento del evento |
| Resiliencia | Si el log falla, la operación de negocio **no** se revierte |
| Persistencia | Los registros **no** se borran con el reset transaccional (se conserva la auditoría) |
| Seguridad | Nunca se registran contraseñas ni tokens |

Detalle en [`docs/business-rules.md`](docs/business-rules.md) (sección 10.1).

## Estructura del monorepo

```
LaRutaDelVino/
├── frontend/
│   ├── src/
│   │   ├── components/     # UI por dominio (dashboard, caja, stock, compras, …)
│   │   ├── config/         # Navegación y configuración de UI
│   │   ├── context/        # Auth y estado global
│   │   ├── layouts/        # Shell principal (sidebar, navbar)
│   │   ├── lib/            # Utilidades (permisos, períodos de caja, semanas ISO)
│   │   ├── pages/          # Pantallas y rutas
│   │   ├── services/       # Cliente API
│   │   ├── types/          # Tipos compartidos del frontend
│   │   ├── utils/          # Helpers (p. ej. etiquetas IVA en indicadores)
│   │   └── routes/         # React Router
│   └── .env.example
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   ├── scripts/        # Utilidades (p. ej. reset transaccional)
│   │   └── seed.ts
│   ├── src/
│   │   ├── auth/
│   │   ├── caja/           # Liquidez, movimientos, reparto de ganancias
│   │   ├── categorias/
│   │   ├── clientes/
│   │   ├── cobranzas/
│   │   ├── common/         # CPV, márgenes de catálogo, IVA, fechas de caja, registro de actividad
│   │   ├── compras/
│   │   ├── config/
│   │   ├── dashboard/
│   │   ├── dev/            # Herramientas DEV: reset transaccional y consulta de actividad
│   │   ├── notas-credito-proveedor/
│   │   ├── productos/
│   │   ├── proveedores/
│   │   ├── stock/
│   │   ├── usuarios/
│   │   ├── ventas/
│   │   └── prisma/
│   └── .env.example
├── docs/
│   └── business-rules.md
├── package.json
└── README.md
```

## Requisitos previos

- [Node.js](https://nodejs.org/) 20 o superior
- [npm](https://www.npmjs.com/) 10 o superior
- [PostgreSQL](https://www.postgresql.org/) 14 o superior

## Configuración inicial

### 1. Instalar dependencias

Desde la raíz del proyecto:

```bash
npm run install:all
```

### 2. Variables de entorno

**Backend** — copiar y ajustar:

```bash
cp backend/.env.example backend/.env
```

Variables relevantes además de la base de datos y JWT:

| Variable | Descripción | Default |
| -------- | ----------- | ------- |
| `DATABASE_URL` | Conexión PostgreSQL | — |
| `CORS_ORIGIN` | Origen(es) del frontend (separar por coma) | `http://localhost:5173` |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Token de sesión | `1d` |
| `IMPUESTOS_IVA` | IVA para cálculos de documentos | `22` |
| `DASHBOARD_DIAS_CREDITO` | Días para considerar deuda vencida | `30` |
| `DASHBOARD_STOCK_UMBRAL` | Umbral de stock bajo en dashboard | `12` |
| `DASHBOARD_STOCK_ROTATION_HIGH` | Umbral de rotación de stock “alta” | `0.67` |
| `DASHBOARD_STOCK_ROTATION_LOW` | Umbral de rotación de stock “baja” | `0.25` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Usuario admin inicial del seed | — |
| `ALERTS_ENABLED` | Activa alertas por email | `false` |
| `ALERTS_TO` | Destinatarios (separar por coma) | — |
| `GOOGLE_EMAIL` / `GOOGLE_PASS` | Gmail y contraseña de aplicación | — |
| `ALERTS_WEEKLY_CRON` | Resumen semanal (domingo 20:00) | `0 20 * * 0` |
| `ALERTS_CHEQUE_CRON` | Cheques con fecha efectiva hoy | `0 7 * * *` |

Con `ALERTS_ENABLED=false` o sin credenciales Gmail, las operaciones del sistema no se ven afectadas.

**Frontend**:

```bash
cp frontend/.env.example frontend/.env
```

### 3. Base de datos

```sql
CREATE DATABASE larutadelvino;
```

```bash
cd backend
npm run prisma:migrate
npm run prisma:seed
```

El cliente Prisma se genera en `backend/src/generated/prisma` (también vía `postinstall`).

**Reset de datos transaccionales** (desarrollo): conserva maestros y borra operaciones.

```bash
cd backend
npm run prisma:reset-transaccional
```

## Ejecución en desarrollo

```bash
# Terminal 1
npm run dev:backend

# Terminal 2
npm run dev:frontend
```

| Servicio   | URL |
| ---------- | --- |
| Frontend   | http://localhost:5173 |
| API        | http://localhost:3000/api |
| Health     | http://localhost:3000/api/health |

La API REST está bajo el prefijo `/api`. Módulos principales: `auth`, `dashboard`, `productos`, `clientes`, `proveedores`, `compras`, `ventas`, `stock`, `cobranzas`, `caja`, `notas-credito-proveedor`, `usuarios`, `dev` (herramientas y actividad, solo `DEV`).

## Scripts disponibles

### Raíz

| Script           | Descripción |
| ---------------- | ----------- |
| `dev:frontend`   | Vite en modo desarrollo |
| `dev:backend`    | NestJS con hot-reload |
| `build:frontend` | Build de producción del frontend |
| `build:backend`  | Compilar backend a `dist/` |
| `install:all`    | Instalar dependencias de ambos proyectos |

### Backend (`backend/`)

| Script            | Descripción |
| ----------------- | ----------- |
| `start:dev`       | Desarrollo con watch |
| `build`           | Compilar |
| `prisma:generate` | Generar cliente Prisma |
| `prisma:migrate`  | Aplicar migraciones |
| `prisma:seed`     | Datos iniciales |
| `prisma:studio`   | Prisma Studio |
| `prisma:reset-transaccional` | Borra datos transaccionales (compras, ventas, stock, cobranzas, pagos, NC, caja, CC). **Conserva** maestros (productos, clientes, proveedores, usuarios). Requiere confirmación implícita vía el script |

## Roles de acceso (resumen)

| Rol | Escritura |
| --- | --------- |
| `DEV` | Todo lo de `ADMIN` + sección **Desarrollador** (registro de actividad y reset transaccional) |
| `ADMIN` | Catálogo, compras, stock, proveedores, productos, notas de crédito, usuarios; ventas y cobranzas; pagos a proveedores y reparto en Caja |
| `USER` | Ventas y cobranzas; lectura en el resto |
| `GUEST` | Solo lectura |

Detalle en [`docs/business-rules.md`](docs/business-rules.md).

## Documentación

- **Indicadores del dashboard:** sección [Indicadores del dashboard](#indicadores-del-dashboard) en este README.
- **Caja y cobranzas:** [`docs/business-rules.md`](docs/business-rules.md) (secciones 8 y 8.1).
- **Registro de actividad (logger):** sección [Registro de actividad (logger)](#registro-de-actividad-logger) en este README y [`docs/business-rules.md`](docs/business-rules.md) (sección 10.1).
- **Alertas por email:** [`docs/business-rules.md`](docs/business-rules.md) (sección 15).
- **Reglas de negocio:** [`docs/business-rules.md`](docs/business-rules.md)
