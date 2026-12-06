-- CreateEnum
CREATE TYPE "ToothStatus" AS ENUM ('NOT_ERUPTED', 'TEETHING', 'ERUPTED');

-- CreateEnum
CREATE TYPE "AudioCategory" AS ENUM ('LAUGH', 'COO', 'FIRST_WORD', 'LULLABY', 'OTHER');

-- CreateTable
CREATE TABLE "ToothRecord" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "toothCode" TEXT NOT NULL,
    "status" "ToothStatus" NOT NULL DEFAULT 'NOT_ERUPTED',
    "eruptedDate" TIMESTAMP(3),
    "symptoms" TEXT,
    "remedyNotes" TEXT,
    "loggedBy" "Parent" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ToothRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AudioKeepsake" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "category" "AudioCategory" NOT NULL DEFAULT 'OTHER',
    "loggedBy" "Parent" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AudioKeepsake_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TimeCapsuleLetter" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "writtenAt" TIMESTAMP(3) NOT NULL,
    "author" "Parent" NOT NULL,
    "isSealed" BOOLEAN NOT NULL DEFAULT false,
    "unlockDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimeCapsuleLetter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ToothRecord_childId_toothCode_key" ON "ToothRecord"("childId", "toothCode");

-- CreateIndex
CREATE UNIQUE INDEX "AudioKeepsake_storageKey_key" ON "AudioKeepsake"("storageKey");

-- CreateIndex
CREATE INDEX "AudioKeepsake_childId_recordedAt_idx" ON "AudioKeepsake"("childId", "recordedAt");

-- CreateIndex
CREATE INDEX "TimeCapsuleLetter_childId_writtenAt_idx" ON "TimeCapsuleLetter"("childId", "writtenAt");

-- AddForeignKey
ALTER TABLE "ToothRecord" ADD CONSTRAINT "ToothRecord_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AudioKeepsake" ADD CONSTRAINT "AudioKeepsake_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeCapsuleLetter" ADD CONSTRAINT "TimeCapsuleLetter_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
