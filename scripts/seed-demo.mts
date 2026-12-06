/**
 * Fills an EMPTY database with a made-up child ("Leo") so you can try the app or
 * take screenshots without real data. Refuses to run if a child profile exists.
 *
 *   npm run demo:seed -- mom@example.com dad@example.com
 *
 * Pass the two emails from ALLOWED_EMAILS so sign-in attributes entries to them.
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { dueDate, getSchedule, offsetDays } from "../src/lib/vaccines";

const [momEmail = "mom@example.com", dadEmail = "dad@example.com"] = process.argv.slice(2).map((e) => e.trim().toLowerCase());
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const DAY = 86_400_000;
const today = new Date();
const utc = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const daysAgo = (n: number, h = 9, m = 0) => {
  const d = new Date(today.getTime() - n * DAY);
  d.setHours(h, m, 0, 0);
  return d;
};

async function main() {
  if (await db.childProfile.count()) {
    console.error("A child profile already exists. The demo seed only runs on an empty database.");
    process.exit(1);
  }

  const dob = utc(new Date(today.getTime() - 330 * DAY)); // about 11 months old
  const at = (days: number) => new Date(dob.getTime() + days * DAY);

  const [mom, dad] = await Promise.all(
    [momEmail, dadEmail].map((email) => db.user.upsert({ where: { email }, update: {}, create: { email } })),
  );

  const child = await db.childProfile.create({
    data: {
      name: "Leo",
      dateOfBirth: dob,
      timeOfBirth: "04:12",
      sex: "MALE",
      pronouns: "HE",
      bloodGroup: "O_POS",
      vaccineSchedule: "WHO",
      birthWeightKg: 3.42,
      birthLengthCm: 50.1,
      birthHeadCm: 34.6,
      pediatricianName: "Dr. Example",
      pediatricianPhone: "+1 555 0100",
      motherPhone: "+1 555 0101",
      fatherPhone: "+1 555 0102",
    },
  });

  // Growth, near the WHO boys' median with a little wobble.
  const growth: [number, number, number, number][] = [
    [31, 4.6, 54.9, 37.4],
    [62, 5.7, 58.6, 39.3],
    [124, 7.1, 64.2, 41.8],
    [183, 8.0, 67.9, 43.4],
    [272, 9.0, 72.4, 45.1],
    [320, 9.5, 74.6, 45.8],
  ];
  await db.growthRecord.createMany({
    data: growth.map(([d, w, h, hc]) => ({ childId: child.id, measuredAt: at(d), weightKg: w, heightCm: h, headCm: hc })),
  });

  // Vaccines: the WHO schedule, with the doses due so far marked given.
  const schedule = getSchedule("WHO")!;
  await db.vaccineRecord.createMany({
    data: schedule.doses.map((d, i) => {
      const due = dueDate(dob, d.at);
      const given = due.getTime() <= today.getTime() - 20 * DAY;
      return {
        childId: child.id,
        scheduleKey: schedule.key,
        vaccineCode: d.code,
        vaccineName: d.name,
        doseLabel: d.dose,
        recommendedAgeDays: offsetDays(d.at),
        dueDate: due,
        sortOrder: i,
        status: given ? ("COMPLETED" as const) : ("UPCOMING" as const),
        administeredAt: given ? due : null,
      };
    }),
  });

  await db.milestone.createMany({
    data: [
      { title: "First smile", category: "SOCIAL" as const, achievedAt: at(42), authorId: mom.id },
      { title: "Rolled over", category: "MOTOR" as const, achievedAt: at(121), authorId: dad.id },
      { title: "First laugh", category: "SOCIAL" as const, achievedAt: at(128), authorId: mom.id },
      { title: "Sat up on his own", category: "MOTOR" as const, achievedAt: at(196), authorId: dad.id },
      { title: "Crawling", category: "MOTOR" as const, achievedAt: at(268), authorId: mom.id },
    ].map((m) => ({ ...m, childId: child.id })),
  });

  // Milk: a week of bottles and nursing, newest today.
  const feeds = [];
  for (let d = 7; d >= 0; d--) {
    const times = d === 0 ? [[6, 40], [10, 5], [13, 30]] : [[6, 30], [10, 0], [13, 30], [17, 0], [20, 30]];
    for (const [i, [h, m]] of times.entries()) {
      const nursing = i === 0;
      feeds.push({
        childId: child.id,
        timestamp: daysAgo(d, h, m),
        type: nursing ? ("BREAST_BOTH" as const) : ("BOTTLE_BREASTMILK" as const),
        amountMl: nursing ? null : [150, 180, 160, 170][i % 4],
        durationMinutes: nursing ? 14 : null,
        loggedBy: i % 2 ? ("DAD" as const) : ("MOM" as const),
      });
    }
  }
  await db.milkFeed.createMany({ data: feeds });

  // Solids: first tastes from six months on.
  const foods: [string, "FRUIT" | "VEGETABLE" | "GRAIN" | "PROTEIN" | "DAIRY", string | null][] = [
    ["Avocado", "FRUIT", null],
    ["Sweet potato", "VEGETABLE", null],
    ["Banana", "FRUIT", null],
    ["Rice porridge", "GRAIN", null],
    ["Carrot", "VEGETABLE", null],
    ["Pear", "FRUIT", null],
    ["Egg", "PROTEIN", "Egg"],
    ["Yogurt", "DAIRY", "Dairy"],
    ["Peanut butter, thinned", "PROTEIN", "Peanut"],
    ["Broccoli", "VEGETABLE", null],
    ["Lentils (dal)", "PROTEIN", null],
    ["Mango", "FRUIT", null],
    ["Oats", "GRAIN", "Wheat"],
    ["Chicken", "PROTEIN", null],
    ["Blueberries", "FRUIT", null],
    ["Peas", "VEGETABLE", null],
  ];
  await db.solidMeal.createMany({
    data: foods.map(([foodName, foodCategory, allergenTag], i) => ({
      childId: child.id,
      timestamp: daysAgo(140 - i * 8, 12, 15),
      mealType: "LUNCH" as const,
      foodName,
      foodCategory,
      prepStyle: i < 6 ? ("PUREE" as const) : ("MASHED" as const),
      amountEaten: (["TASTED", "HALF", "MOST", "ALL"] as const)[i % 4],
      enjoyment: i % 5 === 3 ? ("NEUTRAL" as const) : ("LOVED" as const),
      isFirstTime: true,
      allergenTag,
      loggedBy: i % 2 ? ("DAD" as const) : ("MOM" as const),
    })),
  });
  await db.readinessCheck.createMany({
    data: (["SITS_WITH_SUPPORT", "HEAD_CONTROL", "OPENS_MOUTH", "SWALLOWS", "BRINGS_TO_MOUTH", "GRASPS_OBJECTS"] as const).map((sign) => ({
      childId: child.id,
      sign,
      checked: true,
      checkedDate: at(170),
      loggedBy: "MOM" as const,
    })),
  });

  // Teeth: the two lower centrals are in, an upper central is on its way.
  await db.toothRecord.createMany({
    data: [
      { toothCode: "LOWER_CENTRAL_LEFT", status: "ERUPTED" as const, eruptedDate: at(214), symptoms: "Drooling, chewing everything", loggedBy: "MOM" as const },
      { toothCode: "LOWER_CENTRAL_RIGHT", status: "ERUPTED" as const, eruptedDate: at(229), remedyNotes: "Cold teething ring", loggedBy: "DAD" as const },
      { toothCode: "UPPER_CENTRAL_LEFT", status: "TEETHING" as const, loggedBy: "MOM" as const },
    ].map((t) => ({ ...t, childId: child.id })),
  });

  const eighteenth = new Date(Date.UTC(dob.getUTCFullYear() + 18, dob.getUTCMonth(), dob.getUTCDate()));
  await db.timeCapsuleLetter.createMany({
    data: [
      { title: "The night you were born", body: "You arrived just after four in the morning, and the whole world went quiet.", author: "DAD" as const, isSealed: true, unlockDate: eighteenth, writtenAt: at(2) },
      { title: "Your first laugh", body: "It was at the dog. You laughed so hard you got the hiccups.", author: "MOM" as const, writtenAt: at(128) },
    ].map((l) => ({ ...l, childId: child.id })),
  });

  console.log(`Seeded Leo (born ${dob.toISOString().slice(0, 10)}) for ${momEmail} and ${dadEmail}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
