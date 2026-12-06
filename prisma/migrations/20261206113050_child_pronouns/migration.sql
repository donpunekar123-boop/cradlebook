-- CreateEnum
CREATE TYPE "Pronouns" AS ENUM ('SHE', 'HE', 'THEY');

-- AlterTable
ALTER TABLE "ChildProfile" ADD COLUMN     "pronouns" "Pronouns" NOT NULL DEFAULT 'THEY';

-- Existing profiles keep reading as they did: girls' profiles become "she", boys' "he".
UPDATE "ChildProfile" SET "pronouns" = CASE WHEN "sex" = 'MALE' THEN 'HE'::"Pronouns" ELSE 'SHE'::"Pronouns" END;
