# Especificación funcional — Gestión comercial

Documento de reglas de negocio para desarrolladores. Describe el comportamiento **implementado** en el sistema, más entidades previstas en el modelo que aún no tienen flujo operativo completo.

**Dominio:** distribuidora de vinos que compra a proveedores/bodegas, almacena en ubicaciones, vende a clientes, gestiona cobranzas, crédito de notas de crédito de proveedor y consulta indicadores en un dashboard.

**Stack:** NestJS + Prisma + PostgreSQL (backend), React + Vite + Bootstrap (frontend).

---

## 1. Reglas transversales

### 1.1 Autenticación y autorización

| Regla | Descripción |
|-------|-------------|
| AUTH-01 | Todas las rutas de API requieren JWT, salvo `POST /api/auth/login` y endpoints `@Public()`. |
| AUTH-02 | Login con email + contraseña. Error genérico *"Credenciales inválidas"* si usuario inexistente, inactivo o contraseña incorrecta. |
| AUTH-03 | Contraseñas hasheadas con bcrypt (10 rondas). |
| AUTH-04 | `ADMIN` y `DEV` gestionan usuarios (`/api/usuarios`). |
| AUTH-05 | Escritura protegida con `@Roles()`. Lectura disponible para `ADMIN`, `USER`, `GUEST` y `DEV` autenticados. |
| AUTH-06 | El frontend deshabilita acciones según rol; la autorización definitiva está en el backend. |
| AUTH-07 | Rol `DEV`: mismos permisos operativos que `ADMIN` más acceso a `/api/dev/reset` y sección Desarrollador en UI. |

### 1.2 Roles y permisos de escritura

| Módulo | Roles con escritura |
|--------|---------------------|
| Productos | `ADMIN`, `DEV` |
| Proveedores | `ADMIN`, `DEV` |
| Compras | `ADMIN`, `DEV` |
| Notas de crédito proveedor | `ADMIN`, `DEV` |
| Stock (movimientos manuales y transferencias) | `ADMIN`, `DEV` |
| Clientes | `ADMIN`, `DEV` |
| Ventas | `ADMIN`, `USER`, `DEV` |
| Cobranzas | `ADMIN`, `USER`, `DEV` |
| Usuarios | `ADMIN`, `DEV` |
| Desarrollador (reset) | `DEV` |
| Dashboard | Solo lectura (todos los autenticados) |

### 1.3 Eliminación lógica

| Regla | Descripción |
|-------|-------------|
| SD-01 | Productos, clientes, proveedores y usuarios: `deletedAt` + `activo = false`. |
| SD-02 | No aparecen en listados ni pueden usarse en operaciones nuevas. |

### 1.4 Numeración de documentos

| Entidad | Formato | Ejemplo |
|---------|---------|---------|
| Compra | `COM-NNNN` | `COM-0001` |
| Venta | `VEN-NNNN` | `VEN-0001` |
| Cliente | `CLI-NNNN` | `CLI-0001` |
| Cobranza | `COB-NNNN` | `COB-0001` |
| NC envases | `NCE-NNNN` | `NCE-0001` |
| NC metas | `NCM-NNNN` | `NCM-0001` |
| NC mailing | `NCML-NNNN` | `NCML-0001` |
| Transferencia | `TRA-NNNN` | `TRA-0001` |
| Pago proveedor | `PAG-NNNN` | `PAG-0001` |
| Proveedor | `PROV-NNNN` | `PROV-0001` |

> La numeración usa la tabla `DocumentoSecuencia` con incremento atómico (`INSERT … ON CONFLICT DO UPDATE … RETURNING`). El seed inicializa secuencias desde el máximo existente para no retroceder en bases con datos.

### 1.5 Cálculo de importes (compras y ventas)

Los precios unitarios de línea se ingresan **con IVA incluido**. El sistema descompone neto e IVA según `IMPUESTOS_IVA` (default 22 %).

```
subtotal_línea (neto) = cantidad × precioUnitario / (1 + IVA%)
subtotalMercaderia    = Σ líneas MERCADERIA + ENVASE_COMPRADO/ENVASE_VENDIDO
creditoEnvases        = Σ líneas ENVASE_ENTREGADO + ENVASE_RECIBIDO (valor informativo/contable)
subtotal neto         = subtotalMercaderia − creditoEnvases − creditoNotas
descuento             = min(descuento_monto + descuento_%, subtotal neto)
total                 = subtotal neto con descuento + IVA
```

| Regla | Descripción |
|-------|-------------|
| CALC-01 | Al menos una línea al crear el documento. |
| CALC-02 | Cantidad mínima por línea: `0.0001`. |
| CALC-03 | Descuento no puede superar el subtotal neto aplicable. |

### 1.6 Tipos de línea de detalle

| Tipo | Uso típico | Impacto stock |
|------|------------|---------------|
| `MERCADERIA` | Vino / producto principal | Sí (compra +, venta −) |
| `ENVASE_COMPRADO` | Envase comprado con mercadería | No |
| `ENVASE_VENDIDO` | Envase vendido con mercadería | No |
| `ENVASE_ENTREGADO` | Envase entregado al proveedor (crédito envase) | No |
| `ENVASE_RECIBIDO` | Envase recibido del cliente | Sí en venta (+) |

**Envases (categoría Botellas):** no se controla stock de envases en notas de crédito ni en la vista de stock actual (se excluyen productos de esa categoría).

### 1.7 Cuenta corriente de clientes

| Regla | Descripción |
|-------|-------------|
| CC-01 | `Cliente.saldoCuentaCorriente` > 0 = el cliente debe dinero. |
| CC-02 | Movimientos auditados en `MovimientoCuentaCorriente` (`DEBE` / `HABER`). |
| CC-03 | Venta a cuenta corriente confirmada → `DEBE` por el total. |
| CC-04 | Cobranza → `HABER` por el monto cobrado. |
| CC-05 | Venta al contado → cobranza automática; sin movimiento de CC. |
| CC-06 | `limiteCredito` es informativo; **no se valida** al confirmar ventas. |

### 1.8 Crédito de proveedor (notas de crédito)

| Regla | Descripción |
|-------|-------------|
| CR-01 | `Proveedor.credito` = saldo acumulado **s/IVA** por NC confirmadas, disponible para compras. |
| CR-02 | Al confirmar NC de envases → `credito += subtotal` (s/IVA). |
| CR-03 | Al confirmar compra con `usarCredito = true` → se aplica `min(credito, subtotalMercaderia − creditoEnvases)` y se descuenta del saldo del proveedor. |
| CR-04 | `Compra.creditoAplicado` persiste el monto realmente descontado. |
| CR-05 | No hay vinculación directa NC ↔ compra; el crédito es un saldo global del proveedor. |

### 1.9 Medios de pago

`EFECTIVO`, `TRANSFERENCIA`, `CHEQUE` — en ventas al contado y cobranzas.

---

## 2. Productos

### 2.1 Propósito

Catálogo de vinos y envases asociados a una bodega/proveedor.

### 2.2 Atributos principales (CRUD expuesto)

| Campo | Descripción |
|-------|-------------|
| `codigo` | Único. Identificador de negocio. |
| `linea` | Línea o marca principal. |
| `sigla` | Abreviatura. |
| `descripcion` | Variedad, añada, etc. |
| `presentacion` | Ej. `BOT_750ML`, `BOT_2L`, `TETRA_1L`, … |
| `embalaje` | Tipo de embalaje comercial. |
| `proveedorId` | Bodega/proveedor asociado (tipo `BODEGA` en seed). |
| `categoriaId` | Categoría (ej. tintos, botellas). |
| `precioCompra` / `precioVenta` | Precios de referencia (c/IVA). |
| `precioDeposito` | Precio depósito del envase; se actualiza al confirmar NC de envases. |
| `envaseRetornable` | Si el envase se cobra en compras/ventas. Solo aplica (y se edita) en presentaciones `BOT_1L`, `BOT_1_5L`, `BOT_2L`. Default `true`. |
| `activo` | Solo activos en documentos nuevos. |

### 2.3 Reglas

| ID | Regla |
|----|-------|
| PROD-01 | `codigo` único entre no eliminados. |
| PROD-02 | Eliminación lógica. |
| PROD-03 | Al confirmar compra (línea `MERCADERIA`): actualiza `precioCompra` si el precio de línea es menor o igual al actual. |
| PROD-04 | Al confirmar venta (`MERCADERIA` o `ENVASE_VENDIDO`): actualiza `precioVenta` bajo la misma condición. |
| PROD-05 | Listado con filtros por categoría, bodega, texto, etc. |
| PROD-06 | Solo mercadería con presentación `BOT_1L` / `BOT_1_5L` / `BOT_2L` y `envaseRetornable = true` genera líneas `ENVASE_COMPRADO` / `ENVASE_VENDIDO` por match de presentación con categoría Botellas. |

---

## 3. Proveedores

### 3.1 Propósito

Maestro de proveedores y bodegas. Fuente de productos y destino de compras/NC.

### 3.2 Atributos

| Campo | Descripción |
|-------|-------------|
| `codigo`, `razonSocial` | Identificación. |
| `tipo` | `BODEGA` u otros (`TipoProveedor`). |
| `credito` | Saldo NC s/IVA disponible para compras. |
| `saldoCuentaCorriente` | Deuda neta con el proveedor (positivo = adeudamos; negativo = saldo a favor). |
| Contacto, documento, dirección | Opcionales. |

### 3.3 Reglas

| ID | Regla |
|----|-------|
| PROV-01 | CRUD en frontend (`/proveedores`), escritura `ADMIN`. |
| PROV-02 | Columna **Adeudado** = `max(0, saldoCuentaCorriente)`. |
| PROV-03 | Modal de cuenta corriente: movimientos mensuales (deuda arrastrada, compras recibidas, pagos). |
| PROV-04 | Pagos al proveedor son montos libres (no atados a un pedido); medios: efectivo, transferencia, cheque. |
| PROV-05 | El saldo puede quedar negativo (saldo a favor) si se paga más de lo adeudado. |
| PROV-06 | Listado muestra columna **Crédito (s/IVA)**. |
| PROV-07 | Detalle en modal al hacer clic en la fila. |
| PROV-08 | Eliminación lógica. |

---

## 4. Compras

### 4.1 Flujo de estados

```
BORRADOR ──solicitar──► SOLICITADA ──recibir──► RECIBIDA
    │                        │
    └──cancelar──► CANCELADA └──cancelar──► CANCELADA (revierte crédito)
```

Los pagos al proveedor se gestionan desde la **cuenta corriente** del proveedor (montos libres, no por pedido).

### 4.2 Datos y líneas

- Proveedor, ubicación destino, fecha, descuentos, observaciones.
- Líneas con `tipoLinea`: mercadería y envases (comprado, entregado, recibido según corresponda).
- `usarCredito` (default `true`): aplica crédito del proveedor al **solicitar** si hay saldo.
- **Diferencias** (`CompraDiferencia`): al recibir, opcionalmente registrar producto, cantidad y motivo (faltante, rotura, sobrante, otro) para seguimiento futuro.

### 4.3 Reglas

| ID | Regla |
|----|-------|
| COMP-01 | Solo `BORRADOR` editable o eliminable por el flujo normal. Administrador/DEV pueden habilitar edición en `SOLICITADA`, `RECIBIDA` o `CANCELADA` desde la vista de detalle (`Modificar`). |
| COMP-02 | `BORRADOR` y `SOLICITADA` cancelables; al cancelar solicitada se revierte el crédito aplicado. |
| COMP-03 | Solicitar exige al menos una línea y proveedor/ubicación válidos. |
| COMP-04 | Al solicitar: descuenta crédito del proveedor si corresponde; **no** impacta stock. |
| COMP-05 | Al recibir: `MovimientoStock` tipo `COMPRA` **solo para `MERCADERIA`**; actualiza `precioCompra`; asigna `fechaRecepcion`. |
| COMP-06 | Al recibir, las diferencias **faltante** y **rotura** reducen el stock ingresado; **sobrante** lo incrementa; **otro** solo auditoría. |
| COMP-07 | Al recibir: incrementa `Proveedor.saldoCuentaCorriente` y crea movimiento `DEBE` en cuenta corriente. |
| COMP-08 | Los pagos al proveedor se registran desde la cuenta corriente del proveedor, no desde el pedido. |
| COMP-09 | `RECIBIDA` puede anularse (`POST /api/compras/:id/anular`): revierte stock efectivo recibido, CC proveedor `HABER`, `estado → CANCELADA`. No revierte crédito ya consumido al solicitar. |
| COMP-10 | **Compra histórica** (`compraHistorica: true` en `POST /api/compras`): alta directa en `RECIBIDA` con `fechaRecepcion = fecha`, `estadoPago = PAGADO`, `esHistorica = true`. Impacta stock `COMPRA` (+) y `VENTA` (−) en la misma fecha (neto 0). Actualiza `precioCompra`. **No** genera deuda en CC del proveedor, **no** aplica crédito de NC, **no** envía alertas. En dashboard se trata como vendida en efectivo el mismo día: ventas a `precioVenta` de catálogo y CPV al costo de la compra (impacta ventas y ganancia bruta del mes de `fechaRecepcion`). |
| COMP-11 | Anulación de compra histórica: revierte movimientos `COMPRA` y `VENTA` asociados; **no** toca CC del proveedor; **no** valida stock disponible (impacto neto 0). `estado → CANCELADA`. |
| COMP-12 | Edición admin de `SOLICITADA`: revierte y reaplica crédito NC; actualiza cabecera y líneas. Edición admin de `RECIBIDA`: revierte y reaplica stock (y VENTA si histórica) y CC (si no histórica); mantiene el crédito NC ya aplicado. Edición admin de `CANCELADA`: actualiza cabecera/líneas sin impactar stock/CC. |
| COMP-13 | Restaurar cancelada (`POST /api/compras/:id/restaurar-recibida`, Admin/DEV): `CANCELADA → RECIBIDA`, reaplica stock (y VENTA si histórica) y CC (si no histórica). Si nunca había sido recibida (`fechaRecepcion` nula) y tiene crédito NC, lo vuelve a consumir. |

---

## 5. Notas de crédito de proveedor

### 5.1 Propósito

Registrar crédito del proveedor (principalmente por devolución de envases) y consultar movimientos de crédito.

### 5.2 Tipos

| Tipo | Estado en UI |
|------|----------------|
| `ENVASES` | Formulario y confirmación operativos |
| `METAS` | Pestaña placeholder en alta de nota |
| `MAILING` | Pestaña placeholder en alta de nota |

### 5.3 Flujo NC envases

```
BORRADOR ──confirmar──► CONFIRMADA
    │
    └──eliminar──► (solo borrador)
```

### 5.4 Reglas

| ID | Regla |
|----|-------|
| NC-01 | Listado **exige `proveedorId`**; tabs Notas / Movimientos de crédito. |
| NC-02 | Campo opcional `numeroBodega` (nº asignado por la bodega). |
| NC-03 | Presentaciones de envase fijas: 750 ml, 1 L, 1,5 L, 2 L. |
| NC-04 | **Sin control de stock** al confirmar: no se crean `MovimientoStock`. |
| NC-05 | Al confirmar: `Proveedor.credito += subtotal` (s/IVA); actualiza `precioDeposito` por línea. |
| NC-06 | `GET .../movimientos?proveedorId=` devuelve NC confirmadas (+) y compras con crédito aplicado (−), con saldo acumulado. |
| NC-07 | Alta unificada en `/notas-credito/nueva?proveedorId=`. |

---

## 6. Ventas

### 6.1 Flujo de estados

```
BORRADOR ──confirmar──► CONFIRMADA ──anular──► CANCELADA
    │
    └──cancelar──► CANCELADA
```

Estados `DESPACHADA` y `ENTREGADA` existen en el schema y se incluyen en métricas del **dashboard**, pero **no hay transiciones** implementadas desde la UI.

### 6.2 Formas de pago

- **Contado:** requiere `medioPago`; `estadoPago = PAGADO`; cobranza automática. Si `medioPago = CHEQUE`, se registra `fechaCobroCheque` en la cobranza auto.
- **Cuenta corriente:** `estadoPago = PENDIENTE`; movimiento `DEBE` en CC del cliente. Si `limiteCredito` está definido y la venta lo superaría, la API responde `409 CREDITO_EXCEDIDO`; el usuario puede confirmar igualmente con `X-Confirmar-Credito: true` o `confirmarExcesoCredito: true`.

### 6.3 Anulación de venta confirmada

| ID | Regla |
|----|-------|
| VTA-AN-01 | Solo `CONFIRMADA` puede anularse (`POST /api/ventas/:id/anular`). |
| VTA-AN-02 | CC con cobranzas activas aplicadas: bloqueo hasta anular cobranzas. |
| VTA-AN-03 | Reversión stock append-only: mercadería entra (+), envase recibido sale (−). |
| VTA-AN-04 | CC: movimiento `HABER` y `cliente.saldo -= total`. |
| VTA-AN-05 | Contado: anula cobranza auto sin revertir CC (no hubo movimiento CC). |

### 6.4 Stock en ventas

| ID | Regla |
|----|-------|
| VTA-01 | Validación de stock solo para líneas `MERCADERIA`. |
| VTA-02 | Movimiento `VENTA` (−) solo para `MERCADERIA`. |
| VTA-03 | `ENVASE_RECIBIDO` genera movimiento positivo (entrada de envase). |
| VTA-04 | `ENVASE_VENDIDO` y `ENVASE_ENTREGADO` no generan movimiento de stock. |
| VTA-05 | Stock disponible = suma algebraica de movimientos por `(producto, ubicación)`, **excluyendo** movimientos históricos `NOTA_CREDITO_PROVEEDOR`. |

---

## 7. Stock

### 7.1 Modelo

| Regla | Descripción |
|-------|-------------|
| STK-01 | No hay tabla `Stock`; el saldo es `Σ MovimientoStock.cantidad`. |
| STK-02 | Por par `(productoId, ubicacionId)`. |
| STK-03 | Vista **Stock actual**: solo mercadería (excluye categoría Botellas). |
| STK-04 | Columnas: Código, Producto (descripción), Línea, Presentación, Ubicación, Cantidad. |
| STK-05 | Movimientos `NOTA_CREDITO_PROVEEDOR` **no se listan** ni entran en el saldo operativo. |

### 7.2 Tipos de movimiento (manuales y automáticos)

| Tipo | Origen | Notas |
|------|--------|-------|
| `COMPRA` | Compra confirmada / manual | + cantidad (mercadería) |
| `VENTA` | Venta confirmada / manual | − cantidad (mercadería) |
| `AJUSTE` | Manual | ± cantidad; motivo obligatorio |
| `INVENTARIO` | Manual | Delta = contado − stock actual |
| `NOTA_CREDITO_PROVEEDOR` | *(histórico)* | Ya no se genera al confirmar NC |
| `TRANSFERENCIA` | Transferencia entre ubicaciones | − origen, + destino (par de movimientos) |

### 7.3 Transferencias

| ID | Regla |
|----|-------|
| TRA-01 | `POST /api/transferencias`: confirmación directa (sin borrador). |
| TRA-02 | Origen ≠ destino; solo productos mercadería; stock suficiente en origen. |
| TRA-03 | Número `TRA-NNNN` vía `DocumentoSecuencia`. |

### 7.4 Filtros

Por producto, ubicación y tipo de movimiento (tipos manuales en el desplegable del frontend).

---

## 8. Clientes y cobranzas

- Clientes: maestro, CC, código auto `CLI-NNNN`. UI muestra saldo en rojo si supera `limiteCredito`.
- Cobranzas: manuales con aplicación a ventas pendientes; automáticas en venta al contado. Estado `ACTIVA` | `ANULADA`.
- Anulación cobranza (`POST /api/cobranzas/:id/anular`): marca `ANULADA`, movimiento CC `DEBE` al cliente, recalcula `estadoPago` de ventas afectadas (solo cobranzas activas cuentan).
- Dashboard y caja excluyen cobranzas `ANULADA`.
- Validaciones de montos, pertenencia de ventas al cliente y actualización de `estadoPago`.

Ver secciones históricas del documento para detalle de reglas `COB-01` … `COB-14` (siguen vigentes).

### 8.1 Módulo Caja (`/caja`)

Unifica **cobranzas** (cobros) y **pagos a proveedores** con indicadores de liquidez y reparto manual de ganancias.

| Tab | Contenido |
|-----|-----------|
| Resumen | KPIs mensuales, movimientos del mes, reparto semanal manual |
| Cobranzas | Misma UI que antes en `/cobranzas` (redirige a `/caja/cobranzas`) |
| Pagos | Listado de pagos del mes + registrar pago (mismo endpoint que proveedores) |

**Ganancia líquida del mes:**

```
Ganancia líquida = Σ Cobranza.montoTotal (fecha efectiva en período)
                 − Σ PagoProveedor.monto (fecha efectiva en período)
```

**Fecha efectiva de cobro:**

- Efectivo / transferencia → `Cobranza.fecha`
- Cheque → `Cobranza.fechaCobroCheque` (si existe; si no, `fecha`)

**Fecha efectiva de pago:**

- Efectivo / transferencia → `PagoProveedor.fecha`
- Cheque → `PagoProveedor.fechaCobroCheque` (si existe; si no, `fecha`)

**Ganancia bruta mensual (KPI):** misma fórmula que el dashboard (ventas netas de mercadería − CPV del mes). No depende del flujo de caja.

**Reparto semanal (manual):**

- Período **ISO lunes–domingo**, independiente del selector mensual de liquidez.
- Tres destinos fijos: **vendedor**, **empresa**, **mi reparto** (`RepartoDestino`).
- Base: ganancia bruta de la semana (ventas netas − CPV de esa semana).
- Pool: `max(0, ganancia bruta semana)`.
- Las líneas se registran en `RepartoGananciaLinea` con modo `% ganancia bruta` o `monto fijo ($)`.
- El monto disponible es `pool − Σ monto` de todas las líneas de la semana (cualquier destino, en cualquier orden).
- Al crear una línea, el backend rechaza montos que superen lo disponible.

| ID | Regla |
|----|-------|
| CAJA-01 | Los cobros siguen registrándose vía `/api/cobranzas`; la pestaña Cobranzas no duplica lógica. |
| CAJA-02 | Los pagos se crean solo con `POST /proveedores/:id/registrar-pago` (también desde Caja o cuenta corriente del proveedor). |
| CAJA-03 | La cuenta corriente del proveedor sigue usando `fecha` del pago; Caja usa `fechaCobroCheque` para liquidez de pagos. |
| CAJA-06 | La cuenta corriente del cliente sigue usando `fecha` de la cobranza; Caja usa `fechaCobroCheque` para liquidez de cobros con cheque. |
| CAJA-04 | Si la ganancia bruta semanal es negativa, el pool de reparto es $0. |
| CAJA-05 | Crear/eliminar líneas de reparto solo `ADMIN`; lectura para usuarios autenticados. |

---

## 9. Dashboard

### 9.1 Propósito

Panel en `/` con selector de **mes/año**, KPIs y gráficos.

### 9.2 Indicadores principales

- Ventas del mes (con ticket promedio y variación vs mes anterior; modal explicativo).
- Ganancia bruta (margen %, CPV; modal explicativo).
- Cuentas por cobrar y cobrado del mes (agrupados en una tarjeta contenedora).
- Compras del mes, cuentas por pagar, crédito proveedores, crédito aplicado, NC confirmadas.

### 9.3 Operaciones y análisis

- Valor y rotación de stock, stock bajo, clientes morosos, cantidad de ventas del mes.
- Histórico 12 meses (`ResumenMensual` + mes actual en vivo).
- Gráficos: ventas/compras por día, ventas vs compras, cobrado vs facturado, top productos, categorías, ubicación, forma de pago, proveedores, stock por ubicación.

### 9.4 Cálculo de ganancia bruta (resumen)

```
Ventas netas de mercadería = Σ proporción de venta.subtotal asignada a líneas MERCADERIA
  (sin IVA; descuentos y créditos de cabecera prorrateados; sin envases vendidos)

Ganancia bruta = Ventas netas de mercadería − CPV
Margen bruto % = (Ganancia bruta ÷ Ventas netas de mercadería) × 100

CPV = Σ (cantidad vendida × costo promedio vigente a la fecha de venta)
```

Costo promedio desde compras `RECIBIDA`; fallback `precioCompra` del catálogo. Solo líneas `MERCADERIA` en el CPV. El total facturado (`venta.total`, con IVA) se usa en el KPI de ventas, no en el margen. Las **compras históricas** (`esHistorica`) se tratan como vendidas en efectivo el mismo día de `fechaRecepcion`: ventas a `precioVenta` de catálogo y CPV al costo de compra (impactan ventas y ganancia bruta). Ver comentarios en `dashboard.service.ts` para limitaciones.

### 9.5 Relación compra–venta (catálogo)

Indicador **no mensual** basado en `precioCompra` y `precioVenta` de cada producto **activo**.

```
Margen del producto = (precioVenta − precioCompra) ÷ precioCompra × 100
Promedio del KPI = media simple de márgenes con precio de compra > 0
```

El modal permite simular descuentos % sobre compra y venta (solo visualización; no persiste). Productos con compra en cero se excluyen del promedio.

### 9.6 Snapshot mensual

Al iniciar el backend, si falta el cierre del mes anterior, se persiste en `ResumenMensual` (ventas, ganancia bruta, cuentas por cobrar).

### 9.7 Variables de entorno

`DASHBOARD_DIAS_CREDITO`, `DASHBOARD_STOCK_UMBRAL`, `DASHBOARD_STOCK_ROTATION_HIGH`, `DASHBOARD_STOCK_ROTATION_LOW`.

---

## 10. Usuarios

| Rol | Perfil |
|-----|--------|
| `ADMIN` | Acceso total incl. usuarios |
| `USER` | Ventas y cobranzas + lectura |
| `GUEST` | Solo lectura |

Gestión en `/usuarios` (solo `ADMIN`). Seed con `SEED_ADMIN_*` en `.env`.

---

## 10.1 Registro de actividad

Auditoría **append-only** en tabla `ActividadLog`: quién hizo qué y cuándo.

| Aspecto | Regla |
|---------|-------|
| Escritura | Backend en cada operación relevante (login, CRUD, confirmaciones, anulaciones, reset, etc.) |
| Lectura | Solo rol `DEV` en `/desarrollador` → pestaña **Actividad** (`GET /api/dev/actividad`) |
| Formato UI | Fecha `dd/mm/aaaa` y hora `HH:mm` (zona `America/Montevideo`) |
| Usuario | `usuarioNombre` denormalizado al momento del evento |
| Fallos | Si falla el log, la operación de negocio **no** se revierte |
| Reset | Los logs **no** se borran al reiniciar módulos transaccionales |
| Excluido | Contraseñas, tokens y datos sensibles |

Acciones registradas: `LOGIN`, `LOGOUT`, `CREAR`, `MODIFICAR`, `ELIMINAR`, `CONFIRMAR`, `ANULAR`, `CANCELAR`, `SOLICITAR`, `RECIBIR`, `REGISTRAR_PAGO`, `REGISTRAR_COBRO`, `RESET_SISTEMA`.

---

## 11. Diagrama de impactos al confirmar

### Compra

```
Compra (BORRADOR → SOLICITADA → RECIBIDA)
  ├── Solicitar: descuenta crédito proveedor (si aplica)
  ├── Recibir: MovimientoStock COMPRA (+) por línea MERCADERIA
  ├── Recibir: Producto.precioCompra ← precio línea
  ├── Recibir: CompraDiferencia (opcional; faltante/rotura restan stock, sobrante suma)
  └── Recibir: Proveedor.saldoCuentaCorriente += total; movimiento CC DEBE

Pago al proveedor (desde modal cuenta corriente)
  └── PagoProveedor + movimiento CC HABER (monto libre, sin aplicación por pedido)
```

### NC envases

```
Nota de crédito (BORRADOR → CONFIRMADA)
  ├── Proveedor.credito += subtotal (s/IVA)
  └── Producto.precioDeposito ← precio unitario línea
  (sin movimiento de stock)
```

### Venta al contado / cuenta corriente

Igual que antes: stock (mercadería ± envase recibido), precios, cobranza automática o CC.

---

## 12. Entidades sin flujo operativo completo

| Entidad | Estado |
|---------|--------|
| `PagoProveedor` | Pagos desde Caja y cuenta corriente del proveedor |
| `Presentacion` (tabla) | Compras/ventas usan `Producto` directamente |
| NC metas / mailing | UI placeholder |
| Pagos y CC proveedor | Caja (`/caja/pagos`) + modal cuenta corriente en `/proveedores` |
| PDF documentos | Placeholder en tablas (próximamente) |

---

## 13. Reglas pendientes / mejoras

1. ~~Validar `limiteCredito` en ventas a cuenta corriente.~~ (implementado con override)
2. Transiciones `DESPACHADA` / `ENTREGADA` en ventas.
3. ~~Anulación de documentos confirmados con reversión.~~ (venta confirmada, compra recibida, cobranza activa)
4. ~~Módulo de pagos a proveedores.~~ (parcial: Caja + cuenta corriente)
5. ~~Transferencias entre ubicaciones.~~
6. ~~Numeración transaccional segura.~~
7. NC metas y mailing operativas.
8. ~~Edición/anulación de cobranzas.~~ (anulación implementada)
9. Generación real de PDF.
10. Exposición UI de auditoría `createdBy` / `updatedBy` en detalle de documentos.

---

## 14. Referencia rápida de API

| Módulo | Base path | Escritura |
|--------|-----------|-----------|
| Auth | `/api/auth` | login público |
| Usuarios | `/api/usuarios` | ADMIN |
| Productos | `/api/productos` | ADMIN |
| Categorías | `/api/categorias` | lectura |
| Proveedores | `/api/proveedores` | ADMIN |
| Compras | `/api/compras` | ADMIN |
| Notas de crédito | `/api/notas-credito-proveedor` | ADMIN |
| Ventas | `/api/ventas` | ADMIN, USER |
| Stock | `/api/stock` | movimientos → ADMIN, DEV |
| Transferencias | `/api/transferencias` | ADMIN, DEV |
| Clientes | `/api/clientes` | ADMIN, DEV |
| Cobranzas | `/api/cobranzas` | ADMIN, USER, DEV |
| Caja | `/api/caja` | lectura; líneas reparto → ADMIN, DEV |
| Dashboard | `/api/dashboard` | lectura |
| Desarrollador | `/api/dev` | DEV (reset bloqueado en production; actividad solo lectura) |

---

## 15. Alertas por email

Emails vía Nodemailer (Gmail). Envío **instantáneo** en operaciones clave + **resumen semanal** (domingo 20:00) + cron diario de **cheques** en fecha efectiva.

### Configuración

| Variable | Descripción |
| -------- | ----------- |
| `ALERTS_ENABLED` | `true` para activar el módulo |
| `ALERTS_TO` | Destinatarios (coma) |
| `GOOGLE_EMAIL` / `GOOGLE_PASS` | Cuenta Gmail y contraseña de aplicación |
| `ALERTS_WEEKLY_CRON` | Resumen semanal (default `0 20 * * 0`) |
| `ALERTS_CHEQUE_CRON` | Cheques con fecha efectiva hoy (default `0 7 * * *`) |
| `DASHBOARD_STOCK_UMBRAL` | Umbral para alerta de bajo stock |

### Emails instantáneos

| Evento | Cuándo |
| ------ | ------ |
| Venta confirmada | Al confirmar venta (detalle de productos, envases, IVA y totales) |
| Compra solicitada / recibida / cancelada | En cada transición |
| NC confirmada | Al confirmar nota de crédito |
| Bajo stock | Al cruzar por debajo del umbral (venta, compra, movimiento) |
| Cobranza registrada | Al registrar un cobro (módulo cobranzas o venta contado) |
| Pago a proveedor registrado | Al registrar un pago en cuenta corriente del proveedor |
| Cheque cliente acreditado | Día de `fechaCobroCheque` (cron o al registrar si la fecha ya venció) |
| Cheque proveedor debitado | Día de `fechaCobroCheque` (cron o al registrar si la fecha ya venció) |

### Resumen semanal (domingo 20:00)

Incluye ventas, compras, cobranzas y pagos de la semana ISO actual. Si hay líneas de reparto, muestra el desglose; si no, recordatorio de calcular el reparto de esa semana.

---

*Última actualización: junio 2026.*
