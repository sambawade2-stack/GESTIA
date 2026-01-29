/*
  Warnings:

  - You are about to drop the `occupants` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "occupants" DROP CONSTRAINT "occupants_unitId_fkey";

-- DropTable
DROP TABLE "occupants";
