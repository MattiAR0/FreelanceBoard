-- AlterTable
ALTER TABLE "clients" ADD COLUMN     "has_account" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "password_hash" TEXT;
