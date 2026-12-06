-- CreateEnum
CREATE TYPE "Parent" AS ENUM ('MOM', 'DAD');

-- CreateEnum
CREATE TYPE "MilkFeedType" AS ENUM ('BREAST_LEFT', 'BREAST_RIGHT', 'BREAST_BOTH', 'BOTTLE_BREASTMILK', 'BOTTLE_FORMULA', 'MIXED');

-- CreateEnum
CREATE TYPE "MealType" AS ENUM ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK');

-- CreateEnum
CREATE TYPE "FoodCategory" AS ENUM ('FRUIT', 'VEGETABLE', 'GRAIN', 'PROTEIN', 'DAIRY', 'OTHER');

-- CreateEnum
CREATE TYPE "PrepStyle" AS ENUM ('PUREE', 'MASHED', 'FINGER_FOOD_BLW', 'SOFT_CHUNKS');

-- CreateEnum
CREATE TYPE "AmountEaten" AS ENUM ('NONE', 'TASTED', 'HALF', 'MOST', 'ALL');

-- CreateEnum
CREATE TYPE "Enjoyment" AS ENUM ('LOVED', 'NEUTRAL', 'DISLIKED');

-- CreateEnum
CREATE TYPE "FoodReaction" AS ENUM ('NONE', 'MILD_RASH', 'FUSSY_GAS', 'VOMITING', 'OTHER');

-- CreateEnum
CREATE TYPE "ReadinessSign" AS ENUM ('SITS_WITH_SUPPORT', 'HEAD_CONTROL', 'OPENS_MOUTH', 'SWALLOWS', 'BRINGS_TO_MOUTH', 'GRASPS_OBJECTS');

-- CreateTable
CREATE TABLE "MilkFeed" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "type" "MilkFeedType" NOT NULL,
    "amountMl" DOUBLE PRECISION,
    "durationMinutes" INTEGER,
    "loggedBy" "Parent" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MilkFeed_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SolidMeal" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "mealType" "MealType" NOT NULL,
    "foodName" TEXT NOT NULL,
    "foodCategory" "FoodCategory" NOT NULL,
    "prepStyle" "PrepStyle" NOT NULL,
    "amountOffered" TEXT,
    "amountEaten" "AmountEaten" NOT NULL,
    "enjoyment" "Enjoyment" NOT NULL,
    "isFirstTime" BOOLEAN NOT NULL DEFAULT false,
    "allergenTag" TEXT,
    "reaction" "FoodReaction" NOT NULL DEFAULT 'NONE',
    "reactionNotes" TEXT,
    "loggedBy" "Parent" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SolidMeal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReadinessCheck" (
    "id" TEXT NOT NULL,
    "childId" TEXT NOT NULL,
    "sign" "ReadinessSign" NOT NULL,
    "checked" BOOLEAN NOT NULL DEFAULT false,
    "checkedDate" TIMESTAMP(3),
    "loggedBy" "Parent",
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReadinessCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MilkFeed_childId_timestamp_idx" ON "MilkFeed"("childId", "timestamp");

-- CreateIndex
CREATE INDEX "SolidMeal_childId_timestamp_idx" ON "SolidMeal"("childId", "timestamp");

-- CreateIndex
CREATE INDEX "SolidMeal_childId_foodName_idx" ON "SolidMeal"("childId", "foodName");

-- CreateIndex
CREATE UNIQUE INDEX "ReadinessCheck_childId_sign_key" ON "ReadinessCheck"("childId", "sign");

-- AddForeignKey
ALTER TABLE "MilkFeed" ADD CONSTRAINT "MilkFeed_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SolidMeal" ADD CONSTRAINT "SolidMeal_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadinessCheck" ADD CONSTRAINT "ReadinessCheck_childId_fkey" FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
