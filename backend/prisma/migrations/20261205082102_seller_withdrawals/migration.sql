-- AlterTable
ALTER TABLE "Shop" ADD COLUMN     "bankAccount" TEXT,
ADD COLUMN     "bankHolder" TEXT,
ADD COLUMN     "bankName" TEXT;

-- AlterTable
ALTER TABLE "ShopTransaction" ADD COLUMN     "bankInfo" TEXT,
ADD COLUMN     "processedAt" TIMESTAMP(3),
ADD COLUMN     "rejectReason" TEXT;
