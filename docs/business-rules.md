# Especificación funcional — La Ruta del Vino

Documento de reglas de negocio para desarrolladores. Describe el comportamiento **implementado** en el sistema a la fecha, más entidades previstas en el modelo de datos que aún no tienen flujo operativo.

**Dominio:** distribuidora de vinos que compra a proveedores, almacena en ubicaciones (bodegas/depósitos), vende a clientes y gestiona cobranzas y cuenta corriente.

**Stack de referencia:** NestJS + Prisma + PostgreSQL (backend), React + Vite (frontend).

---

## 1. Reglas transversales

### 1.1 Autenticación y autorización

| Regla | Descripción |
|-------|-------------|
| AUTH-01 | Todas las rutas de API requieren JWT, salvo `POST /api/auth/login` y endpoints marcados `@Public()`. |
| AUTH-02 | El login valida email + contraseña. Si el usuario no existe, está inactivo o la contraseña es incorrecta, se responde con error genérico *"Credenciales inválidas"* (no se revela cuál falló). |
| AUTH-03 | Las contraseñas se almacenan hasheadas con bcrypt (10 rondas). |
| AUTH-04 | Solo el rol `ADMIN` puede registrar nuevos usuarios vía `POST /api/auth/register`. |
| AUTH-05 | Los endpoints de escritura están protegidos por rol mediante `@Roles()`. La lectura (listados y detalle) está disponible para cualquier usuario autenticado, salvo restricciones futuras. |
| AUTH-06 | El frontend replica los permisos de escritura deshabilitando botones y formularios según el rol del usuario logueado. La autorización **definitiva** está en el backend. |

### 1.2 Roles y permisos de escritura

| Módulo | Roles con escritura |
|--------|---------------------|
| Productos | `ADMIN`, `DEPOSITO` |
| Compras | `ADMIN`, `DEPOSITO` |
| Stock (movimientos manuales) | `ADMIN`, `DEPOSITO` |
| Clientes | `ADMIN`, `VENDEDOR` |
| Ventas | `ADMIN`, `VENDEDOR` |
| Cobranzas | `ADMIN`, `VENDEDOR` |
| Usuarios (registro) | `ADMIN` |

**Lectura:** todos los roles autenticados (`ADMIN`, `VENDEDOR`, `DEPOSITO`) pueden consultar listados y detalles de los módulos implementados.

### 1.3 Eliminación lógica (soft delete)

| Regla | Descripción |
|-------|-------------|
| SD-01 | Productos, clientes y usuarios no se borran físicamente: se marca `deletedAt` y `activo = false`. |
| SD-02 | Los registros con `deletedAt != null` no aparecen en listados ni pueden usarse en operaciones nuevas. |
| SD-03 | Proveedores y ubicaciones siguen el mismo criterio de `deletedAt` + `activo` para operaciones, aunque no tienen CRUD expuesto en frontend. |

### 1.4 Numeración de documentos

Los números se generan secuencialmente según el conteo de registros existentes (incluye cancelados):

| Entidad | Formato | Ejemplo |
|---------|---------|---------|
| Compra | `COM-NNNN` | `COM-0001` |
| Venta | `VEN-NNNN` | `VEN-0001` |
| Cliente | `CLI-NNNN` | `CLI-0001` |
| Cobranza (recibo) | `COB-NNNN` | `COB-0001` |

> **Nota para desarrolladores:** la numeración por `count()` puede generar huecos o colisiones en entornos concurrentes. Considerar secuencia dedicada o bloqueo transaccional si escala la carga.

### 1.5 Cálculo de importes en documentos

Aplica a **compras** y **ventas**:

```
subtotal_línea = cantidad × precioUnitario
subtotal       = Σ subtotal_línea
descuento      = min(descuento_ingresado, subtotal)
total          = subtotal − descuento
```

| Regla | Descripción |
|-------|-------------|
| CALC-01 | Cada documento debe tener al menos una línea de detalle al crearlo. |
| CALC-02 | Cantidad mínima por línea: `0.0001` (4 decimales). |
| CALC-03 | Precio unitario mínimo: `0` (2 decimales). |
| CALC-04 | Descuento mínimo: `0`. No puede superar el subtotal. |

### 1.6 Cuenta corriente de clientes

| Regla | Descripción |
|-------|-------------|
| CC-01 | `Cliente.saldoCuentaCorriente` representa la deuda del cliente. Valor positivo = el cliente debe dinero. |
| CC-02 | Cada movimiento queda auditado en `MovimientoCuentaCorriente` con tipo `DEBE` (aumenta deuda) o `HABER` (reduce deuda). |
| CC-03 | Venta a cuenta corriente confirmada → movimiento `DEBE` por el total de la venta. |
| CC-04 | Cobranza registrada → movimiento `HABER` por el monto cobrado. |
| CC-05 | Venta al contado **no** genera movimiento de cuenta corriente; se registra cobranza automática. |
| CC-06 | `limiteCredito` es informativo en pantalla. **No se valida** al confirmar ventas (regla pendiente de implementar). |

### 1.7 Medios de pago

Valores permitidos (`MedioPago`):

- `EFECTIVO`
- `TRANSFERENCIA`
- `CHEQUE`

Se usan en ventas al contado y en cobranzas.

---

## 2. Productos

### 2.1 Propósito

Catálogo de vinos y bebidas que la distribuidora compra, almacena y vende.

### 2.2 Atributos principales

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| `codigo` | Sí | Identificador único de negocio. |
| `nombre` | Sí | Denominación del producto. |
| `marca` | No | Marca o bodega. |
| `tipoEnvase` | Sí | `BOTELLA`, `TETRA`, `FUNDA`, `CAJA`. |
| `unidadVenta` | Sí | Unidad en la que se comercializa: `BOTELLA`, `CAJA`, `FUNDA`, `TETRA`. |
| `precioCompra` | Sí | Precio de referencia de compra (≥ 0). |
| `precioVenta` | Sí | Precio de referencia de venta (≥ 0). |
| `activo` | No (default `true`) | Productos inactivos no pueden usarse en compras/ventas nuevas. |

Campos en schema no expuestos en el CRUD actual: `categoriaId`, `unidadBase`, `volumenUnidadBase`, `descripcion`, `presentaciones`.

### 2.3 Reglas de negocio

| ID | Regla |
|----|-------|
| PROD-01 | El `codigo` debe ser único entre productos no eliminados. |
| PROD-02 | Al crear o editar, los textos (`codigo`, `nombre`, `marca`) se recortan (trim). |
| PROD-03 | La eliminación es lógica: `deletedAt` + `activo = false`. |
| PROD-04 | Solo productos `activo = true` y sin `deletedAt` pueden incluirse en líneas de compra o venta. |
| PROD-05 | Al **confirmar una compra**, el `precioCompra` del producto se actualiza con el `precioUnitario` de cada línea. |
| PROD-06 | Al **confirmar una venta**, el `precioVenta` del producto se actualiza con el `precioUnitario` de cada línea. |
| PROD-07 | El precio en el documento (compra/venta) puede diferir del precio de referencia del maestro; el maestro se sincroniza al confirmar. |

### 2.4 Presentaciones (modelo de datos, sin UI)

Existe la entidad `Presentacion` (formatos comprables/vendibles con conversión a unidad base). **Compras y ventas operan directamente sobre `Producto`**, sin selección de presentación. Las transferencias de stock (no implementadas) sí referencian presentación.

---

## 3. Compras

### 3.1 Propósito

Registrar ingresos de mercadería desde proveedores hacia una ubicación de destino.

### 3.2 Flujo de estados

```
BORRADOR ──confirmar──► RECIBIDA
    │
    └──cancelar──► CANCELADA
```

| Estado | Significado |
|--------|-------------|
| `BORRADOR` | Documento editable. Sin impacto en stock. |
| `RECIBIDA` | Mercadería ingresada. Genera movimientos de stock. Estado final operativo. |
| `CANCELADA` | Anulada en borrador. Sin impacto en stock. |
| `CONFIRMADA` | Existe en el enum del schema pero **no se usa** en el flujo actual (se salta directo a `RECIBIDA`). |

### 3.3 Datos del documento

| Campo | Descripción |
|-------|-------------|
| `proveedorId` | Proveedor activo y no eliminado. |
| `ubicacionDestinoId` | Ubicación activa donde ingresa el stock. |
| `fecha` | Fecha del documento. |
| `fechaRecepcion` | Se asigna automáticamente al confirmar. |
| `detalles[]` | Líneas: `productoId`, `cantidad`, `precioUnitario`, `subtotal`. |
| `descuento`, `observaciones` | Opcionales. |

### 3.4 Reglas de negocio

| ID | Regla |
|----|-------|
| COMP-01 | Solo compras en `BORRADOR` pueden editarse o cancelarse. |
| COMP-02 | Para confirmar, debe haber al menos un producto en el detalle. |
| COMP-03 | Todos los productos del detalle deben existir, estar activos y no eliminados. |
| COMP-04 | El proveedor y la ubicación destino deben existir, estar activos y no eliminados. |
| COMP-05 | Al confirmar, por cada línea se crea un `MovimientoStock` tipo `COMPRA` con cantidad **positiva** en la ubicación destino. |
| COMP-06 | El movimiento referencia la compra (`referenciaId`) y lleva motivo `Compra {numero}`. |
| COMP-07 | Al confirmar, se actualiza `precioCompra` de cada producto (ver PROD-05). |
| COMP-08 | Una compra confirmada **no puede revertirse** ni editarse con la lógica actual. |
| COMP-09 | `estadoPago` existe en el modelo (`PENDIENTE` por defecto) pero **no hay flujo de pagos a proveedor** implementado. |

### 3.5 Permisos

Escritura: `ADMIN`, `DEPOSITO`.

---

## 4. Ventas

### 4.1 Propósito

Registrar salida de mercadería hacia clientes, con forma de pago y consecuencias en stock y cuenta corriente.

### 4.2 Flujo de estados

```
BORRADOR ──confirmar──► CONFIRMADA
    │
    └──cancelar──► CANCELADA
```

Estados `DESPACHADA` y `ENTREGADA` existen en el schema pero **no tienen transiciones implementadas**.

### 4.3 Datos del documento

| Campo | Descripción |
|-------|-------------|
| `clienteId` | Cliente activo y no eliminado. |
| `ubicacionOrigenId` | Ubicación de donde sale el stock. |
| `fecha` | Fecha de la venta. |
| `fechaEntrega` | Opcional. |
| `formaPago` | `CONTADO` o `CUENTA_CORRIENTE`. Obligatoria al confirmar. |
| `medioPago` | Obligatorio si `formaPago = CONTADO`. Nulo si es cuenta corriente. |
| `detalles[]` | Líneas: `productoId`, `cantidad`, `precioUnitario`, `subtotal`. |
| `estadoPago` | `PENDIENTE` (default), `PARCIAL`, `PAGADO`. |

### 4.4 Formas de pago

#### Contado (`CONTADO`)

| ID | Regla |
|----|-------|
| VTA-C01 | Requiere `medioPago` (`EFECTIVO`, `TRANSFERENCIA` o `CHEQUE`). |
| VTA-C02 | Al confirmar: `estadoPago = PAGADO`. |
| VTA-C03 | Al confirmar: se crea automáticamente una `Cobranza` por el total de la venta, con aplicación total a esa venta. |
| VTA-C04 | No se genera movimiento de cuenta corriente. |

#### Cuenta corriente (`CUENTA_CORRIENTE`)

| ID | Regla |
|----|-------|
| VTA-CC01 | `medioPago` queda en `null`. |
| VTA-CC02 | Al confirmar: `estadoPago = PENDIENTE`. |
| VTA-CC03 | Al confirmar: movimiento `DEBE` en cuenta corriente por el total. |
| VTA-CC04 | Al confirmar: `saldoCuentaCorriente` del cliente aumenta en el total de la venta. |
| VTA-CC05 | El cobro posterior se gestiona en el módulo Cobranzas. |

### 4.5 Reglas de stock y validación

| ID | Regla |
|----|-------|
| VTA-01 | Solo ventas en `BORRADOR` pueden editarse o cancelarse. |
| VTA-02 | Para confirmar, debe haber al menos un producto y una forma de pago definida. |
| VTA-03 | Antes de confirmar se valida stock disponible en `ubicacionOrigenId` por cada producto. |
| VTA-04 | Stock disponible = `SUM(cantidad)` de movimientos para `(productoId, ubicacionId)`. |
| VTA-05 | Si el stock es insuficiente, la confirmación falla con mensaje indicando producto y cantidad disponible. |
| VTA-06 | Al confirmar, por cada línea se crea `MovimientoStock` tipo `VENTA` con cantidad **negativa**. |
| VTA-07 | Al confirmar, se actualiza `precioVenta` del producto (ver PROD-06). |

### 4.6 Permisos

Escritura: `ADMIN`, `VENDEDOR`.

---

## 5. Stock

### 5.1 Propósito

Controlar existencias por producto y ubicación mediante un libro de movimientos (no hay tabla de stock fijo).

### 5.2 Modelo de stock

| Regla | Descripción |
|-------|-------------|
| STK-01 | **No existe tabla `Stock`.** El stock actual es la suma algebraica de `MovimientoStock.cantidad`. |
| STK-02 | Cantidades positivas = entradas. Cantidades negativas = salidas. |
| STK-03 | El stock se calcula por par `(productoId, ubicacionId)`. |

### 5.3 Tipos de movimiento

| Tipo | Origen | Signo de cantidad | Reglas |
|------|--------|-------------------|--------|
| `COMPRA` | Confirmación de compra (automático) o manual | Positivo | Manual: cantidad > 0. |
| `VENTA` | Confirmación de venta (automático) o manual | Negativo | Manual: se ingresa cantidad > 0 y se almacena como negativo. |
| `AJUSTE` | Manual | Positivo o negativo | Cantidad ≠ 0. **Motivo obligatorio.** |
| `INVENTARIO` | Manual (conteo físico) | Delta calculado | Se ingresa `cantidadContada`; el sistema calcula `delta = contada − stock_actual`. Si delta = 0, no se registra. |

### 5.4 Reglas de validación

| ID | Regla |
|----|-------|
| STK-04 | Todo movimiento manual requiere producto y ubicación activos y no eliminados. |
| STK-05 | Si el movimiento resultante dejaría el stock en negativo, la operación se rechaza. |
| STK-06 | Los movimientos automáticos de venta aplican la misma validación de stock insuficiente. |
| STK-07 | Los movimientos pueden filtrarse por `productoId`, `ubicacionId` y `tipo`. |
| STK-08 | El listado de stock actual agrupa por producto + ubicación y muestra la suma. |

### 5.5 Ubicaciones

| Tipo | Uso |
|------|-----|
| `BODEGA` | Punto de almacenamiento comercial. |
| `DEPOSITO` | Depósito logístico. |

Las ubicaciones se crean vía seed (`Bodega Norte`, `Bodega Sur`, `Depósito Central`). No hay CRUD de ubicaciones en frontend.

### 5.6 Transferencias (modelo de datos, sin flujo)

Existe `Transferencia` con estados `BORRADOR`, `CONFIRMADA`, `CANCELADA` y detalle con presentaciones. **No hay módulo implementado** que genere movimientos de transferencia entre ubicaciones.

### 5.7 Permisos

Consulta: todos los roles autenticados.  
Movimientos manuales: `ADMIN`, `DEPOSITO`.

---

## 6. Clientes

### 6.1 Propósito

Maestro de clientes a quienes se vende. Soporta ventas, cobranzas y cuenta corriente.

### 6.2 Atributos principales

| Campo | Obligatorio | Descripción |
|-------|-------------|-------------|
| `codigo` | Auto | Generado como `CLI-NNNN`. |
| `razonSocial` | Sí | Nombre legal o principal. |
| `nombreFantasia` | No | En API/frontend se expone como `nombreComercial`. |
| `documento` | No | En API/frontend se expone como `rut`. |
| `direccion`, `telefono`, `email` | No | Datos de contacto. |
| `zona` | No | Existe en schema; no expuesto en CRUD actual. |
| `limiteCredito` | No | Tope de crédito informativo (≥ 0). |
| `saldoCuentaCorriente` | Auto | Deuda actual. Default `0`. No editable manualmente. |
| `activo` | Auto | Default `true`. |

### 6.3 Reglas de negocio

| ID | Regla |
|----|-------|
| CLI-01 | El `codigo` se genera automáticamente al crear; no es editable. |
| CLI-02 | Si se informa RUT/documento, debe ser único entre clientes no eliminados. |
| CLI-03 | La eliminación es lógica (`deletedAt` + `activo = false`). |
| CLI-04 | Solo clientes activos y no eliminados pueden usarse en ventas y cobranzas. |
| CLI-05 | El saldo de cuenta corriente solo se modifica por ventas confirmadas a cuenta corriente y por cobranzas registradas. |
| CLI-06 | Editar datos del cliente no afecta ventas ni cobranzas históricas. |

### 6.4 Permisos

Escritura: `ADMIN`, `VENDEDOR`.

---

## 7. Cobranzas

### 7.1 Propósito

Registrar pagos recibidos de clientes y aplicarlos a ventas adeudadas. Mantener historial y actualizar cuenta corriente.

### 7.2 Origen de las cobranzas

| Origen | Cuándo | Aplicación |
|--------|--------|------------|
| Automática | Venta al contado confirmada | Cobranza por el total, aplicada 100 % a esa venta. |
| Manual | Módulo Cobranzas | Usuario selecciona ventas y montos. |

### 7.3 Datos del cobro

| Campo | Descripción |
|-------|-------------|
| `numeroRecibo` | Auto: `COB-NNNN`. |
| `clienteId` | Cliente activo. |
| `fecha` | Fecha del cobro. |
| `montoTotal` | Importe total recibido (> 0). |
| `medioPago` | `EFECTIVO`, `TRANSFERENCIA` o `CHEQUE`. |
| `aplicaciones[]` | Par `ventaId` + `montoAplicado` (> 0). |
| `observaciones` | Opcional. |

### 7.4 Consulta de deuda (`GET .../clientes/:id/deuda`)

Devuelve:

- Saldo de cuenta corriente y límite de crédito del cliente.
- Ventas pendientes: confirmadas, forma de pago `CUENTA_CORRIENTE`, `estadoPago` en `PENDIENTE` o `PARCIAL`, con saldo > 0.

Para cada venta pendiente:

```
montoPagado    = Σ cobranzasAplicadas.montoAplicado
saldoPendiente = venta.total − montoPagado
```

### 7.5 Reglas al registrar un cobro manual

| ID | Regla |
|----|-------|
| COB-01 | Debe haber al menos una aplicación. |
| COB-02 | La suma de `montoAplicado` debe coincidir con `montoTotal` (tolerancia ±0,01). |
| COB-03 | No puede haber dos aplicaciones a la misma venta en un mismo cobro. |
| COB-04 | Cada venta aplicada debe pertenecer al cliente del cobro. |
| COB-05 | Cada venta debe estar confirmada (no `BORRADOR` ni `CANCELADA`). |
| COB-06 | Cada venta debe ser a `CUENTA_CORRIENTE`. |
| COB-07 | `montoAplicado` no puede superar el saldo pendiente de la venta. |
| COB-08 | Tras registrar: se actualiza `estadoPago` de cada venta afectada. |
| COB-09 | Tras registrar: movimiento `HABER` en cuenta corriente por `montoTotal`. |
| COB-10 | Tras registrar: `saldoCuentaCorriente` del cliente disminuye en `montoTotal`. |

### 7.6 Actualización de `estadoPago` de la venta

```
montoPagado = Σ aplicaciones de cobranzas a esa venta

si montoPagado >= total − 0.01  → PAGADO
si montoPagado > 0              → PARCIAL
si no                           → PENDIENTE
```

### 7.7 Historial

| ID | Regla |
|----|-------|
| COB-11 | El listado de cobranzas admite filtro por `clienteId`. |
| COB-12 | Orden: fecha descendente, luego creación descendente. |
| COB-13 | El detalle incluye aplicaciones con número, fecha y total de cada venta. |
| COB-14 | Las cobranzas **no se pueden anular ni editar** con la lógica actual. |

### 7.8 Permisos

Escritura: `ADMIN`, `VENDEDOR`.  
Consulta de deuda e historial: todos los roles autenticados.

---

## 8. Usuarios

### 8.1 Propósito

Control de acceso al sistema.

### 8.2 Roles

| Rol | Perfil operativo |
|-----|------------------|
| `ADMIN` | Acceso total. Único que puede registrar usuarios. |
| `VENDEDOR` | Clientes, ventas y cobranzas. |
| `DEPOSITO` | Productos, compras y stock. |

### 8.3 Atributos

| Campo | Descripción |
|-------|-------------|
| `email` | Único. Usado para login. |
| `password` | Mínimo 6 caracteres. Almacenado hasheado. |
| `nombre` | Mínimo 2 caracteres. |
| `rol` | Default `VENDEDOR` al crear. |
| `activo` | Default `true`. Usuario inactivo no puede iniciar sesión. |

### 8.4 Reglas de negocio

| ID | Regla |
|----|-------|
| USR-01 | El login exige usuario activo y no eliminado (`deletedAt = null`). |
| USR-02 | Solo `ADMIN` puede crear usuarios vía API (`POST /api/auth/register`). |
| USR-03 | No puede registrarse un email duplicado. |
| USR-04 | `GET /api/auth/me` devuelve perfil del usuario autenticado (sin contraseña). |
| USR-05 | El módulo de gestión de usuarios en frontend **no está implementado** (placeholder). No hay listado, edición ni baja de usuarios desde la UI. |
| USR-06 | No hay endpoints de administración de usuarios (`/api/usuarios`) expuestos; solo servicio interno usado por auth. |

### 8.5 Usuario inicial (seed)

| Campo | Valor por defecto |
|-------|-------------------|
| Email | `admin@larutadelvino.com` |
| Contraseña | `Admin123!` |
| Rol | `ADMIN` |

Configurable con variables `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_ADMIN_NOMBRE`.

---

## 9. Entidades relacionadas sin flujo operativo

Estas entidades existen en el modelo Prisma pero **no tienen módulo ni reglas de negocio activas** en la aplicación:

| Entidad | Estado |
|---------|--------|
| `Categoria` | Sin CRUD. |
| `Presentacion` | Sin CRUD. Compras/ventas no la usan. |
| `Transferencia` | Sin módulo. |
| `Proveedor` | Solo listado interno para compras + seed. Sin CRUD en frontend. |
| `PagoProveedor` / `PagoProveedorAplicacion` | Sin módulo. Compras no impactan cuenta corriente de proveedor. |
| `MovimientoCuentaCorriente` (proveedor) | Sin flujo para proveedores. |

---

## 10. Diagrama de impactos al confirmar operaciones

### Confirmar compra

```
Compra (BORRADOR → RECIBIDA)
  ├── MovimientoStock COMPRA (+) por línea
  └── Producto.precioCompra ← precioUnitario de línea
```

### Confirmar venta al contado

```
Venta (BORRADOR → CONFIRMADA)
  ├── MovimientoStock VENTA (−) por línea
  ├── Producto.precioVenta ← precioUnitario de línea
  ├── Venta.estadoPago = PAGADO
  ├── Cobranza automática (montoTotal = total)
  └── CobranzaAplicacion (100 % a la venta)
```

### Confirmar venta a cuenta corriente

```
Venta (BORRADOR → CONFIRMADA)
  ├── MovimientoStock VENTA (−) por línea
  ├── Producto.precioVenta ← precioUnitario de línea
  ├── Venta.estadoPago = PENDIENTE
  ├── MovimientoCuentaCorriente DEBE
  └── Cliente.saldoCuentaCorriente += total
```

### Registrar cobranza manual

```
Cobranza
  ├── CobranzaAplicacion por cada venta
  ├── Venta.estadoPago → PAGADO | PARCIAL
  ├── MovimientoCuentaCorriente HABER
  └── Cliente.saldoCuentaCorriente −= montoTotal
```

---

## 11. Reglas pendientes / mejoras sugeridas

Lista de comportamientos **no implementados** que el modelo o el dominio sugieren:

1. **Validar `limiteCredito`** al confirmar ventas a cuenta corriente.
2. **Estados logísticos de venta:** `DESPACHADA`, `ENTREGADA`.
3. **Estado intermedio de compra:** `CONFIRMADA` antes de `RECIBIDA`.
4. **Anulación** de ventas/compras confirmadas con reversión de stock y cuenta corriente.
5. **Módulo de pagos a proveedores** y cuenta corriente de proveedor.
6. **Transferencias** entre ubicaciones.
7. **CRUD de usuarios** en frontend y API de administración.
8. **Numeración transaccional** sin riesgo de colisión.
9. **Uso de presentaciones** en compras/ventas para conversión de unidades.
10. **Edición/anulación de cobranzas** con reversión de aplicaciones y saldo.

---

## 12. Referencia rápida de API

| Módulo | Base path | Escritura |
|--------|-----------|-----------|
| Auth | `/api/auth` | `register` → ADMIN |
| Productos | `/api/productos` | ADMIN, DEPOSITO |
| Clientes | `/api/clientes` | ADMIN, VENDEDOR |
| Compras | `/api/compras` | ADMIN, DEPOSITO |
| Ventas | `/api/ventas` | ADMIN, VENDEDOR |
| Stock | `/api/stock` | movimientos → ADMIN, DEPOSITO |
| Cobranzas | `/api/cobranzas` | ADMIN, VENDEDOR |

---

*Última actualización: según implementación del monorepo LaRutaDelVino.*
