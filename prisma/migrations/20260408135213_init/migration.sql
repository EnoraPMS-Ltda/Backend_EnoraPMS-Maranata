/*
  Warnings:

  - You are about to drop the `Usuario` table. If the table is not empty, all the data it contains will be lost.
  - Changed the type of `status` on the `RoomStatus` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'IT_SUPPORT', 'COLLABORATOR');

-- CreateEnum
CREATE TYPE "RoomStatusType" AS ENUM ('FREE', 'OCCUPIED', 'RESERVED', 'CLEANING', 'MAINTENANCE');

-- AlterTable
ALTER TABLE "RoomStatus" DROP COLUMN "status",
ADD COLUMN     "status" "RoomStatusType" NOT NULL;

-- DropTable
DROP TABLE "Usuario";

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'COLLABORATOR',

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
