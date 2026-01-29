-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('CHAMBRE', 'STUDIO', 'APPARTEMENT', 'MAGASIN', 'CANTINE', 'MAISON', 'IMMEUBLE');

-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('ACTIF', 'EN_RETARD', 'PREAVIS', 'INACTIF');

-- CreateEnum
CREATE TYPE "PaymentType" AS ENUM ('LOYER', 'CAUTION');

-- CreateEnum
CREATE TYPE "PaymentMode" AS ENUM ('ESPECES', 'VIREMENT', 'MOBILE_MONEY', 'CHEQUE');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID');

-- CreateTable
CREATE TABLE "properties" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "ownerName" TEXT NOT NULL,
    "ownerPhone" TEXT,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "properties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" TEXT NOT NULL,
    "type" "UnitType" NOT NULL,
    "prix" DOUBLE PRECISION NOT NULL,
    "surface" DOUBLE PRECISION,
    "numeroCompteur" TEXT,
    "parentPropertyId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenants" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "email" VARCHAR(255),
    "cni" TEXT,
    "cautionPayee" BOOLEAN NOT NULL DEFAULT false,
    "montantCaution" DOUBLE PRECISION,
    "dateEntree" TIMESTAMP(3),
    "dateFin" TIMESTAMP(3),
    "statut" "TenantStatus" NOT NULL DEFAULT 'ACTIF',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "unitId" TEXT,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "montantVerse" DOUBLE PRECISION NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "PaymentType" NOT NULL,
    "reliquat" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "modePaiement" "PaymentMode" NOT NULL,
    "note" TEXT,
    "netToOwner" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "agencyFees" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "invoiceNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "unitId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "occupants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "cni" TEXT,
    "unitId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "occupants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agency_config" (
    "id" TEXT NOT NULL,
    "agencyName" TEXT NOT NULL DEFAULT 'GESTIA',
    "lateDayThreshold" INTEGER NOT NULL DEFAULT 5,
    "commissionRate" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agency_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenants_cni_key" ON "tenants"("cni");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_unitId_key" ON "tenants"("unitId");

-- CreateIndex
CREATE UNIQUE INDEX "payments_invoiceNumber_key" ON "payments"("invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "occupants_cni_key" ON "occupants"("cni");

-- CreateIndex
CREATE UNIQUE INDEX "occupants_unitId_key" ON "occupants"("unitId");

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_parentPropertyId_fkey" FOREIGN KEY ("parentPropertyId") REFERENCES "properties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "occupants" ADD CONSTRAINT "occupants_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;
