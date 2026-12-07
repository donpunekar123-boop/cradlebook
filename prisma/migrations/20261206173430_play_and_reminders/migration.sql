-- CreateEnum
CREATE TYPE "DevPillar" AS ENUM ('PHYSICAL_MOTOR', 'COGNITIVE_LANGUAGE', 'SENSORY_CREATIVITY', 'SOCIO_EMOTIONAL');

-- CreateEnum
CREATE TYPE "PlayEnjoyment" AS ENUM ('LOVED', 'CURIOUS', 'NEUTRAL', 'TIRED');

-- CreateEnum
CREATE TYPE "MilestoneState" AS ENUM ('NOT_YET', 'EMERGING', 'OBSERVED');

-- CreateEnum
CREATE TYPE "ToyStatus" AS ENUM ('ON_SHELF', 'STORED', 'OUTGROWN');

-- CreateEnum
CREATE TYPE "ReminderCategory" AS ENUM ('FEEDING', 'PLAY', 'VACCINE', 'MEDICINE', 'TOY_ROTATION', 'KEEPSAKE', 'CUSTOM');

-- CreateEnum
CREATE TYPE "ReminderSchedule" AS ENUM ('ONCE', 'DAILY', 'WEEKLY', 'MONTHLY', 'INTERVAL_DAYS', 'FEED_GAP_HOURS');

-- CreateEnum
CREATE TYPE "NotificationRecipient" AS ENUM ('MOM', 'DAD', 'BOTH');

-- CreateTable
CREATE TABLE "PlaySessionLog" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "playedAt" TIMESTAMP(3) NOT NULL,
    "enjoyment" "PlayEnjoyment" NOT NULL,
    "whatLitHerUp" TEXT,
    "everydayCue" TEXT,
    "loggedBy" "Parent" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlaySessionLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MilestoneProgress" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "milestoneCode" TEXT NOT NULL,
    "pillar" "DevPillar" NOT NULL,
    "status" "MilestoneState" NOT NULL DEFAULT 'NOT_YET',
    "observedDate" TIMESTAMP(3),
    "linkedPhotoId" TEXT,
    "linkedAudioId" TEXT,
    "notes" TEXT,
    "loggedBy" "Parent" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MilestoneProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ToyItem" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brandOrSource" TEXT,
    "pillar" "DevPillar" NOT NULL,
    "ageRangeMonths" TEXT NOT NULL,
    "status" "ToyStatus" NOT NULL DEFAULT 'STORED',
    "lastRotatedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ToyItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "userEmail" TEXT NOT NULL,
    "parentRole" "Parent" NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "deviceLabel" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reminder" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "systemKey" TEXT,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "category" "ReminderCategory" NOT NULL,
    "scheduleType" "ReminderSchedule" NOT NULL,
    "timeOfDay" TEXT,
    "intervalValue" INTEGER,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "nextTriggerAt" TIMESTAMP(3) NOT NULL,
    "lastTriggeredAt" TIMESTAMP(3),
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "notifyMom" BOOLEAN NOT NULL DEFAULT true,
    "notifyDad" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reminder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userEmail" TEXT NOT NULL,
    "parentRole" "Parent" NOT NULL,
    "pushEnabled" BOOLEAN NOT NULL DEFAULT false,
    "quietHoursStart" TEXT NOT NULL DEFAULT '22:00',
    "quietHoursEnd" TEXT NOT NULL DEFAULT '07:00',
    "vaccineLeadDays" INTEGER NOT NULL DEFAULT 3,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InAppNotification" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "recipientRole" "NotificationRecipient" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "actionUrl" TEXT,
    "category" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "dedupeKey" TEXT,
    "snoozedUntil" TIMESTAMP(3),
    "reminderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InAppNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlaySessionLog_childId_playedAt_idx" ON "PlaySessionLog"("childId", "playedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MilestoneProgress_childId_milestoneCode_key" ON "MilestoneProgress"("childId", "milestoneCode");

-- CreateIndex
CREATE INDEX "ToyItem_childId_status_idx" ON "ToyItem"("childId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_parentRole_idx" ON "PushSubscription"("parentRole");

-- CreateIndex
CREATE INDEX "Reminder_enabled_nextTriggerAt_idx" ON "Reminder"("enabled", "nextTriggerAt");

-- CreateIndex
CREATE UNIQUE INDEX "Reminder_childId_systemKey_key" ON "Reminder"("childId", "systemKey");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userEmail_key" ON "NotificationPreference"("userEmail");

-- CreateIndex
CREATE UNIQUE INDEX "InAppNotification_dedupeKey_key" ON "InAppNotification"("dedupeKey");

-- CreateIndex
CREATE INDEX "InAppNotification_childId_createdAt_idx" ON "InAppNotification"("childId", "createdAt");

-- AddForeignKey
ALTER TABLE "PlaySessionLog" ADD CONSTRAINT "PlaySessionLog_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MilestoneProgress" ADD CONSTRAINT "MilestoneProgress_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MilestoneProgress" ADD CONSTRAINT "MilestoneProgress_linkedPhotoId_fkey" FOREIGN KEY ("linkedPhotoId") REFERENCES "MediaItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MilestoneProgress" ADD CONSTRAINT "MilestoneProgress_linkedAudioId_fkey" FOREIGN KEY ("linkedAudioId") REFERENCES "AudioKeepsake"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ToyItem" ADD CONSTRAINT "ToyItem_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reminder" ADD CONSTRAINT "Reminder_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InAppNotification" ADD CONSTRAINT "InAppNotification_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InAppNotification" ADD CONSTRAINT "InAppNotification_reminderId_fkey" FOREIGN KEY ("reminderId") REFERENCES "Reminder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
