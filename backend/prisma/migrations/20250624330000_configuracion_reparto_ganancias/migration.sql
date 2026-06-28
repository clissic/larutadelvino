-- CreateTable
CREATE TABLE "ConfiguracionRepartoGanancias" (
    "id" UUID NOT NULL,
    "porcentajeEmpleados" DECIMAL(5,2) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracionRepartoGanancias_pkey" PRIMARY KEY ("id")
);

-- Seed singleton (50% empleados)
INSERT INTO "ConfiguracionRepartoGanancias" ("id", "porcentajeEmpleados", "updatedAt")
VALUES (gen_random_uuid(), 50.00, CURRENT_TIMESTAMP);
