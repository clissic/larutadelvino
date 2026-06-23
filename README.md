# La Ruta del Vino

Sistema de gestión para una distribuidora de vinos.

## Stack tecnológico

| Capa        | Tecnología                          |
| ----------- | ----------------------------------- |
| Frontend    | React + TypeScript + Vite + Bootstrap |
| Backend     | NestJS + TypeScript                 |
| Base de datos | PostgreSQL                        |
| ORM         | Prisma                              |

## Estructura del monorepo

```
LaRutaDelVino/
├── frontend/                 # React + Vite + Bootstrap
│   ├── src/
│   │   ├── config/           # Variables de entorno tipadas
│   │   ├── services/         # Cliente HTTP base (api.ts)
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   └── vite.config.ts
├── backend/                  # NestJS + Prisma
│   ├── prisma/
│   │   └── schema.prisma     # Esquema de base de datos
│   ├── generated/prisma/     # Cliente Prisma generado
│   ├── src/
│   │   ├── config/           # Configuración centralizada
│   │   ├── prisma/           # PrismaModule y PrismaService
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma.config.ts      # Configuración CLI de Prisma 7
│   └── .env.example
├── package.json              # Scripts de conveniencia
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

O por separado:

```bash
cd frontend && npm install
cd ../backend && npm install
```

### 2. Configurar variables de entorno

**Backend** — copiar el ejemplo y ajustar los valores:

```bash
cp backend/.env.example backend/.env
```

**Frontend** — copiar el ejemplo:

```bash
cp frontend/.env.example frontend/.env
```

### 3. Base de datos

Crear la base de datos en PostgreSQL (ejemplo):

```sql
CREATE DATABASE larutadelvino;
```

Aplicar migraciones y cargar datos iniciales:

```bash
cd backend
npm run prisma:migrate    # aplica la migración init
npm run prisma:seed       # bodegas, depósito y usuario admin
```

> El cliente de Prisma se genera en `backend/generated/prisma`. El script `postinstall` lo regenera automáticamente tras `npm install`.

### Credenciales del administrador (seed)

Por defecto (configurable en `backend/.env`):

| Campo    | Valor                      |
| -------- | -------------------------- |
| Email    | `admin@larutadelvino.com`  |
| Password | `Admin123!`                |

## Ejecución en desarrollo

Abrir dos terminales:

**Terminal 1 — Backend** (puerto 3000 por defecto):

```bash
npm run dev:backend
```

**Terminal 2 — Frontend** (puerto 5173 por defecto):

```bash
npm run dev:frontend
```

- Frontend: http://localhost:5173
- API: http://localhost:3000
- Health check: http://localhost:3000/api/health

## Scripts disponibles

### Raíz

| Script            | Descripción                    |
| ----------------- | ------------------------------ |
| `dev:frontend`    | Inicia Vite en modo desarrollo |
| `dev:backend`     | Inicia NestJS con hot-reload   |
| `build:frontend`  | Compila el frontend            |
| `build:backend`   | Compila el backend             |
| `install:all`     | Instala deps de ambos proyectos |

### Backend (`backend/`)

| Script              | Descripción                         |
| ------------------- | ----------------------------------- |
| `start:dev`         | Desarrollo con watch                |
| `build`             | Compilar a `dist/`                  |
| `prisma:generate`   | Generar cliente Prisma              |
| `prisma:migrate`    | Crear y aplicar migraciones         |
| `prisma:seed`       | Cargar datos iniciales (seed)       |
| `prisma:studio`     | Abrir Prisma Studio                 |

## Próximos pasos

La arquitectura base está lista. Pendiente de implementar:

- Módulos de negocio (vinos, clientes, pedidos, stock, etc.)
- Autenticación y autorización
- Validación de DTOs
- Tests unitarios e integración
