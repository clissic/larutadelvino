# Gestión comercial

Sistema de gestión para una distribuidora de vinos: catálogo, compras, ventas, stock, cobranzas, proveedores, notas de crédito y panel de control.

## Stack tecnológico

| Capa          | Tecnología                            |
| ------------- | ------------------------------------- |
| Frontend      | React + TypeScript + Vite + Bootstrap |
| Backend       | NestJS + TypeScript                   |
| Base de datos | PostgreSQL                            |
| ORM           | Prisma                                |

## Módulos implementados

| Módulo              | Descripción breve |
| ------------------- | ----------------- |
| **Dashboard**       | KPIs financieros y operativos, gráficos de ventas/compras/stock, histórico mensual |
| **Productos**       | Catálogo de vinos (línea, presentación, categoría, bodega/proveedor) |
| **Proveedores**     | Maestro de proveedores y bodegas, saldo de crédito NC |
| **Compras**         | Ingreso de mercadería y envases, aplicación de crédito del proveedor |
| **Notas de crédito**| NC de envases (operativas), metas y mailing (estructura preparada) |
| **Ventas**          | Salida de mercadería, envases vendidos/recibidos, contado o cuenta corriente |
| **Stock**           | Stock actual y movimientos por producto/ubicación (solo mercadería en pantalla) |
| **Clientes**        | Maestro y cuenta corriente |
| **Cobranzas**       | Cobros manuales y automáticos (venta al contado) |
| **Usuarios**        | Gestión de accesos (solo `ADMIN`) |

Las reglas de negocio detalladas están en [`docs/business-rules.md`](docs/business-rules.md).

## Indicadores del dashboard

El panel en `/` usa un selector de **mes/año**. Los montos pueden mostrarse **con IVA (c/IVA)** o **sin IVA (s/IVA)** según el indicador; eso aparece en la etiqueta de cada tarjeta.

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
| **Histórico mensual** | Últimos 12 meses: ventas (c/IVA), ganancia bruta (s/IVA), cuentas por cobrar (c/IVA). Meses cerrados desde snapshot; mes actual en vivo. |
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

## Estructura del monorepo

```
LaRutaDelVino/
├── frontend/
│   ├── src/
│   │   ├── components/     # UI por dominio (dashboard, stock, compras, …)
│   │   ├── pages/          # Pantallas y rutas
│   │   ├── services/       # Cliente API
│   │   ├── types/          # Tipos compartidos del frontend
│   │   └── routes/         # React Router
│   └── .env.example
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── productos/
│   │   ├── proveedores/
│   │   ├── compras/
│   │   ├── notas-credito-proveedor/
│   │   ├── ventas/
│   │   ├── stock/
│   │   ├── clientes/
│   │   ├── cobranzas/
│   │   ├── usuarios/
│   │   ├── config/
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
| `IMPUESTOS_IVA` | IVA para cálculos de documentos | `22` |
| `DASHBOARD_DIAS_CREDITO` | Días para considerar deuda vencida | `30` |
| `DASHBOARD_STOCK_UMBRAL` | Umbral de stock bajo en dashboard | `12` |
| `DASHBOARD_STOCK_ROTATION_HIGH` | Umbral de rotación de stock “alta” | `0.67` |
| `DASHBOARD_STOCK_ROTATION_LOW` | Umbral de rotación de stock “baja” | `0.25` |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | Usuario admin inicial del seed | — |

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

## Roles de acceso (resumen)

| Rol    | Escritura |
| ------ | --------- |
| `ADMIN` | Catálogo, compras, stock, proveedores, productos, usuarios; ventas y cobranzas |
| `USER`  | Ventas y cobranzas; lectura en el resto |
| `GUEST` | Solo lectura |

Detalle en [`docs/business-rules.md`](docs/business-rules.md).

## Documentación

- **Indicadores del dashboard:** sección [Indicadores del dashboard](#indicadores-del-dashboard) en este README.
- **Reglas de negocio:** [`docs/business-rules.md`](docs/business-rules.md)
