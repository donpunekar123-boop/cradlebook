-- CreateEnum
CREATE TYPE "UnitSystem" AS ENUM ('METRIC', 'IMPERIAL');

-- CreateEnum
CREATE TYPE "Sex" AS ENUM ('FEMALE', 'MALE');

-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "VaccineSchedule" AS ENUM ('WHO', 'IAP', 'CDC', 'CUSTOM');

-- CreateEnum
CREATE TYPE "AllergySeverity" AS ENUM ('MILD', 'MODERATE', 'SEVERE');

-- CreateEnum
CREATE TYPE "VaccineStatus" AS ENUM ('UPCOMING', 'COMPLETED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "HealthEventType" AS ENUM ('DOCTOR_VISIT', 'SYMPTOM', 'TEMPERATURE', 'MEDICATION', 'ALLERGY_REACTION', 'NOTE');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('PHOTO', 'VIDEO', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "MediaSource" AS ENUM ('GOOGLE_PHOTOS', 'UPLOAD');

-- CreateEnum
CREATE TYPE "MilestoneCategory" AS ENUM ('FIRST', 'MOTOR', 'LANGUAGE', 'SOCIAL', 'COGNITIVE', 'CELEBRATION', 'OTHER');

-- CreateEnum
CREATE TYPE "PickerSessionStatus" AS ENUM ('PENDING', 'IMPORTING', 'DONE', 'EXPIRED', 'FAILED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("provider","providerAccountId")
);

-- CreateTable
CREATE TABLE "Session" (
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationToken_pkey" PRIMARY KEY ("identifier","token")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "userId" TEXT NOT NULL,
    "unitSystem" "UnitSystem" NOT NULL DEFAULT 'METRIC',
    "pinEnabled" BOOLEAN NOT NULL DEFAULT false,
    "pinHash" TEXT,
    "lockAfterMinutes" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "ChildProfile" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nickname" TEXT,
    "dateOfBirth" DATE NOT NULL,
    "timeOfBirth" TEXT,
    "sex" "Sex" NOT NULL DEFAULT 'FEMALE',
    "bloodGroup" "BloodGroup" NOT NULL DEFAULT 'UNKNOWN',
    "birthWeightKg" DECIMAL(5,3),
    "birthLengthCm" DECIMAL(5,2),
    "birthHeadCm" DECIMAL(5,2),
    "pediatricianName" TEXT,
    "pediatricianPhone" TEXT,
    "clinicName" TEXT,
    "clinicAddress" TEXT,
    "insuranceProvider" TEXT,
    "insuranceNumber" TEXT,
    "nationalId" TEXT,
    "emergencyNotes" TEXT,
    "vaccineSchedule" "VaccineSchedule" NOT NULL DEFAULT 'WHO',
    "avatarMediaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChildProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Allergy" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "allergen" TEXT NOT NULL,
    "reaction" TEXT,
    "severity" "AllergySeverity" NOT NULL DEFAULT 'MILD',
    "notedAt" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Allergy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthRecord" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "measuredAt" DATE NOT NULL,
    "weightKg" DECIMAL(5,3),
    "heightCm" DECIMAL(5,2),
    "headCm" DECIMAL(5,2),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VaccineRecord" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "scheduleKey" "VaccineSchedule" NOT NULL,
    "vaccineCode" TEXT NOT NULL,
    "vaccineName" TEXT NOT NULL,
    "doseLabel" TEXT NOT NULL,
    "recommendedAgeDays" INTEGER NOT NULL,
    "dueDate" DATE NOT NULL,
    "status" "VaccineStatus" NOT NULL DEFAULT 'UPCOMING',
    "administeredAt" DATE,
    "clinicName" TEXT,
    "doctorName" TEXT,
    "batchNumber" TEXT,
    "notes" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VaccineRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthLog" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "type" "HealthEventType" NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "symptoms" TEXT[],
    "temperatureC" DECIMAL(4,2),
    "medicationName" TEXT,
    "dosage" TEXT,
    "frequency" TEXT,
    "startDate" DATE,
    "endDate" DATE,
    "doctorName" TEXT,
    "clinicName" TEXT,
    "diagnosis" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HealthLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MediaItem" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "kind" "MediaKind" NOT NULL,
    "source" "MediaSource" NOT NULL,
    "googleMediaId" TEXT,
    "storageKey" TEXT NOT NULL,
    "thumbnailKey" TEXT,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "durationMs" INTEGER,
    "blurDataUrl" TEXT,
    "originalName" TEXT,
    "takenAt" TIMESTAMP(3),
    "caption" TEXT,
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Milestone" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "MilestoneCategory" NOT NULL DEFAULT 'FIRST',
    "achievedAt" DATE NOT NULL,
    "emoji" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhotoPickerSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pickerUri" TEXT NOT NULL,
    "status" "PickerSessionStatus" NOT NULL DEFAULT 'PENDING',
    "expireTime" TIMESTAMP(3),
    "importedCount" INTEGER NOT NULL DEFAULT 0,
    "skippedCount" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PhotoPickerSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_HealthAttachments" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_HealthAttachments_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_MilestoneMedia" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_MilestoneMedia_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_VaccineAttachments" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_VaccineAttachments_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "ChildProfile_avatarMediaId_key" ON "ChildProfile"("avatarMediaId");

-- CreateIndex
CREATE INDEX "Allergy_childId_idx" ON "Allergy"("childId");

-- CreateIndex
CREATE INDEX "GrowthRecord_childId_measuredAt_idx" ON "GrowthRecord"("childId", "measuredAt");

-- CreateIndex
CREATE INDEX "VaccineRecord_childId_dueDate_idx" ON "VaccineRecord"("childId", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "VaccineRecord_childId_scheduleKey_vaccineCode_doseLabel_key" ON "VaccineRecord"("childId", "scheduleKey", "vaccineCode", "doseLabel");

-- CreateIndex
CREATE INDEX "HealthLog_childId_occurredAt_idx" ON "HealthLog"("childId", "occurredAt");

-- CreateIndex
CREATE INDEX "HealthLog_childId_type_idx" ON "HealthLog"("childId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "MediaItem_googleMediaId_key" ON "MediaItem"("googleMediaId");

-- CreateIndex
CREATE INDEX "MediaItem_childId_takenAt_idx" ON "MediaItem"("childId", "takenAt");

-- CreateIndex
CREATE INDEX "MediaItem_childId_isFavorite_idx" ON "MediaItem"("childId", "isFavorite");

-- CreateIndex
CREATE INDEX "Milestone_childId_achievedAt_idx" ON "Milestone"("childId", "achievedAt");

-- CreateIndex
CREATE INDEX "PhotoPickerSession_userId_createdAt_idx" ON "PhotoPickerSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "_HealthAttachments_B_index" ON "_HealthAttachments"("B");

-- CreateIndex
CREATE INDEX "_MilestoneMedia_B_index" ON "_MilestoneMedia"("B");

-- CreateIndex
CREATE INDEX "_VaccineAttachments_B_index" ON "_VaccineAttachments"("B");

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChildProfile" ADD CONSTRAINT "ChildProfile_avatarMediaId_fkey" FOREIGN KEY ("avatarMediaId") REFERENCES "MediaItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allergy" ADD CONSTRAINT "Allergy_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthRecord" ADD CONSTRAINT "GrowthRecord_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VaccineRecord" ADD CONSTRAINT "VaccineRecord_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthLog" ADD CONSTRAINT "HealthLog_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaItem" ADD CONSTRAINT "MediaItem_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhotoPickerSession" ADD CONSTRAINT "PhotoPickerSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_HealthAttachments" ADD CONSTRAINT "_HealthAttachments_A_fkey" FOREIGN KEY ("A") REFERENCES "HealthLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_HealthAttachments" ADD CONSTRAINT "_HealthAttachments_B_fkey" FOREIGN KEY ("B") REFERENCES "MediaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MilestoneMedia" ADD CONSTRAINT "_MilestoneMedia_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MilestoneMedia" ADD CONSTRAINT "_MilestoneMedia_B_fkey" FOREIGN KEY ("B") REFERENCES "Milestone"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_VaccineAttachments" ADD CONSTRAINT "_VaccineAttachments_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_VaccineAttachments" ADD CONSTRAINT "_VaccineAttachments_B_fkey" FOREIGN KEY ("B") REFERENCES "VaccineRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
