/**
 * Five-minute, screen-free play ideas for a parent to read in 30 seconds, then
 * put the phone down. Each one practises everyday skills that CDC, AAP and
 * Pathways.org describe for their age, and cites the page it comes from.
 *
 * Rules for this file: no promises of faster development, no "genius" or
 * "advanced" claims, nothing that needs a screen. Safety notes stay in. Ids are
 * stored in PlaySessionLog.activityId: never rename one.
 */
import { DEV_SOURCES as S, type Pillar, type Source } from "@/data/dev-sources";
import type { AssetSlug } from "@/data/assets-3d";

export const BRACKETS = ["0-3", "4-6", "6-9", "9-12", "12-18"] as const;
export type Bracket = (typeof BRACKETS)[number];

export const BRACKET_LABEL: Record<Bracket, string> = {
  "0-3": "0–3 months",
  "4-6": "4–6 months",
  "6-9": "6–9 months",
  "9-12": "9–12 months",
  "12-18": "12–18 months",
};

/** Whole months of age → their bracket. */
export function bracketFor(ageMonths: number): Bracket {
  if (ageMonths < 4) return "0-3";
  if (ageMonths < 6) return "4-6";
  if (ageMonths < 9) return "6-9";
  if (ageMonths < 12) return "9-12";
  return "12-18";
}

export type PlayActivity = {
  id: string;
  title: string;
  brackets: Bracket[];
  pillar: Pillar;
  minutes: number;
  asset: AssetSlug;
  steps: string[];
  /** What they are practising, in plain words. */
  why: string;
} & Source;

const a = (x: Omit<PlayActivity, "minutes"> & { minutes?: number }): PlayActivity => ({ minutes: 5, ...x });

export const PLAY_ACTIVITIES: PlayActivity[] = [
  // ───────────── 0–3 months ─────────────
  a({
    id: "tummy-chest",
    title: "Tummy time on your chest",
    brackets: ["0-3"],
    pillar: "PHYSICAL_MOTOR",
    asset: "teddy-bear",
    steps: [
      "Recline a little and lay them tummy-down on your chest while they are awake.",
      "Talk or sing so they lift their head to find your face.",
      "Stop when they tire; a few short sessions a day add up.",
    ],
    why: "Lifting their head on their tummy",
    ...S.aapTummy,
  }),
  a({
    id: "face-talk",
    title: "Face-to-face chat",
    brackets: ["0-3", "4-6"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "teddy-bear",
    steps: [
      "Hold them about 20–30 cm from your face when they are calm and alert.",
      "Talk slowly, smile, then pause and wait for them to answer with a look, coo or wiggle.",
      "Answer what they do, as if it were their turn in a conversation.",
    ],
    why: "Watching faces and smiling back",
    ...S.aapSocial0to3,
  }),
  a({
    id: "slow-tracking",
    title: "Follow the toy",
    brackets: ["0-3"],
    pillar: "SENSORY_CREATIVITY",
    asset: "rainbow",
    steps: [
      "Lay them on their back and hold a high-contrast toy above their chest.",
      "Move it slowly from one side to the other and let their eyes catch up.",
      "Try it again from the other side.",
    ],
    why: "Tracking a moving toy with their eyes",
    ...S.pwSensory,
  }),
  a({
    id: "gentle-rock-song",
    title: "Rock and hum",
    brackets: ["0-3"],
    pillar: "SENSORY_CREATIVITY",
    asset: "musical-notes",
    steps: [
      "Hold them close and sway or rock slowly.",
      "Hum a quiet tune or the same lullaby each time.",
      "Notice which rhythm settles them best and keep it for fussy moments.",
    ],
    why: "Calming with rocking, touch and gentle sounds",
    ...S.pwSensory,
  }),
  a({
    id: "sound-hunt",
    title: "Where is that sound",
    brackets: ["0-3", "4-6"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "bell",
    steps: [
      "Out of their sight, shake a soft rattle or call their name on one side.",
      "Wait for them to turn or still, then show them the rattle and smile.",
      "Repeat from the other side. Keep sounds gentle.",
    ],
    why: "Noticing sounds and turning towards your voice",
    ...S.aapHearing,
  }),
  a({
    id: "open-hands",
    title: "Hand massage",
    brackets: ["0-3"],
    pillar: "PHYSICAL_MOTOR",
    asset: "yarn",
    steps: [
      "Stroke the back of their hand gently so their fingers open.",
      "Rub their palm with your thumb and let them grip your finger.",
      "Name each finger as you go.",
    ],
    why: "Opening their hands and grasping",
    ...S.cdc2,
  }),
  a({
    id: "copy-coos",
    title: "Copy their coos",
    brackets: ["0-3", "4-6"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "musical-notes",
    steps: [
      "When they make a sound, make the same sound back.",
      "Pause, and give them time to reply.",
      "Keep the back-and-forth going while they are interested.",
    ],
    why: "Taking turns with sounds",
    ...S.cdc4,
  }),
  a({
    id: "bicycle-legs",
    title: "Kick and stretch",
    brackets: ["0-3", "4-6"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "On their back on a firm mat, gently cycle their legs, then let them kick freely.",
      "Hold a soft toy near their feet for them to push against.",
      "Sing a counting rhyme in time with their kicks.",
    ],
    why: "Moving both arms and legs",
    ...S.cdc2,
  }),

  // ───────────── 4–6 months ─────────────
  a({
    id: "tummy-reach",
    title: "Reach on your tummy",
    brackets: ["4-6", "6-9"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "Place them on their tummy on a mat with a favourite toy just in front of their hands.",
      "Get down to their eye level and cheer them on as they push up and reach.",
      "Move the toy a little to one side so they shift their weight.",
    ],
    why: "Pushing up on their arms and reaching",
    ...S.pwTummy,
  }),
  a({
    id: "dangle-swat",
    title: "Swat the toy",
    brackets: ["4-6"],
    pillar: "PHYSICAL_MOTOR",
    asset: "bell",
    steps: [
      "On their back, hold a soft toy within reach of their hands.",
      "Let them swing at it and bat it; wiggle it when they touch it.",
      "Hand it to them to hold once they have had a few tries.",
    ],
    why: "Swinging at toys and holding them",
    ...S.cdc4,
  }),
  a({
    id: "mirror-smiles",
    title: "Mirror friend",
    brackets: ["4-6", "6-9"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "mirror",
    steps: [
      "Hold them in front of a safe, unbreakable mirror.",
      "Point to their reflection and yours, and say their name.",
      "Smile and wave at the mirror together.",
    ],
    why: "Enjoying their own reflection",
    ...S.cdc6,
  }),
  a({
    id: "raspberry-talk",
    title: "Raspberries and squeals",
    brackets: ["4-6", "6-9"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "musical-notes",
    steps: [
      "Blow a raspberry and wait to see if they try one too.",
      "Copy any squeal, gurgle or raspberry they make.",
      "Take turns, leaving space for their answer.",
    ],
    why: "Blowing raspberries and taking turns",
    ...S.cdc6,
  }),
  a({
    id: "texture-tour",
    title: "Texture tour",
    brackets: ["4-6", "6-9"],
    pillar: "SENSORY_CREATIVITY",
    asset: "yarn",
    steps: [
      "Gather 3 safe fabrics: a soft muslin, a knit, a crinkly cloth.",
      "Let them touch each one with their hands and feet while you name it: “soft”, “bumpy”, “crinkly”.",
      "Watch their face to see which one they like.",
    ],
    why: "Exploring textures with both hands",
    ...S.pwSensory,
  }),
  a({
    id: "midline-pass",
    title: "Pass across the middle",
    brackets: ["4-6", "6-9"],
    pillar: "PHYSICAL_MOTOR",
    asset: "puzzle-piece",
    steps: [
      "Hold a rattle in front of them, slightly to their left.",
      "Let them reach with their right hand across their body, then switch sides.",
      "Once they grab it, see if they pass it to their other hand.",
    ],
    why: "Reaching across their body and using both hands",
    ...S.aapMove4to7,
  }),
  a({
    id: "supported-roll",
    title: "Roll and find",
    brackets: ["4-6", "6-9"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "On a soft floor mat, put a toy just beyond their side.",
      "Help them roll by gently guiding their hip over; let them finish the roll.",
      "Celebrate when they get to the toy.",
    ],
    why: "Rolling from tummy to back and back again",
    ...S.cdc6,
  }),
  a({
    id: "name-everything",
    title: "Narrate the room",
    brackets: ["4-6", "6-9", "9-12"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "books",
    steps: [
      "Carry them around a room and name what they look at: lamp, window, cup.",
      "Let them touch safe things as you name them.",
      "Use short, warm sentences and the same words each time.",
    ],
    why: "Hearing words linked to the things they see",
    ...S.aapLang4to7,
  }),
  a({
    id: "laugh-games",
    title: "Gentle tickle game",
    brackets: ["4-6", "6-9"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "teddy-bear",
    steps: [
      "Walk your fingers slowly up their arm saying “up, up, up”.",
      "Pause before a gentle tickle so they anticipate it.",
      "Stop if they look away or fuss; that is them saying “enough”.",
    ],
    why: "Laughing and reading your cues",
    ...S.cdc6,
  }),

  // ───────────── 6–9 months ─────────────
  a({
    id: "sit-and-play",
    title: "Supported sitting play",
    brackets: ["6-9"],
    pillar: "PHYSICAL_MOTOR",
    asset: "teddy-bear",
    steps: [
      "Sit them between your legs or in a U of cushions on the floor.",
      "Put two toys in front of them so they lean on their hands and reach.",
      "Stay close; let them wobble and catch their balance.",
    ],
    why: "Sitting, balancing and leaning on their hands",
    ...S.aapMove4to7,
  }),
  a({
    id: "peekaboo-cloth",
    title: "Peek-a-boo",
    brackets: ["6-9", "9-12"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "teddy-bear",
    steps: [
      "Hide your face behind a cloth and ask “where did I go?”",
      "Pop out with a smile: “peek-a-boo”.",
      "Let them pull the cloth off your face themselves.",
    ],
    why: "Learning that people still exist when hidden",
    ...S.cdc9,
  }),
  a({
    id: "hide-under-cloth",
    title: "Toy under a cloth",
    brackets: ["6-9", "9-12"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "puzzle-piece",
    steps: [
      "While they watch, half-cover a toy with a light cloth.",
      "Ask “where did it go?” and let them pull the cloth away.",
      "When that is easy, cover it completely.",
    ],
    why: "Looking for things that drop out of sight",
    ...S.aapCog8to12,
  }),
  a({
    id: "serve-return-babble",
    title: "Babble conversation",
    brackets: ["6-9", "9-12"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "musical-notes",
    steps: [
      "Sit face to face and wait for them to babble.",
      "Answer in the same sounds, “ba-ba-ba”, then add a real word: “ball”.",
      "Pause again and let them lead the next turn.",
    ],
    why: "Back-and-forth babbling",
    ...S.aapLang8to12,
  }),
  a({
    id: "bang-and-drum",
    title: "Kitchen drum",
    brackets: ["6-9", "9-12"],
    pillar: "SENSORY_CREATIVITY",
    asset: "musical-notes",
    steps: [
      "Give them a wooden spoon and an upturned pot or plastic bowl.",
      "Show them how to bang it, then hand the spoon over.",
      "Try loud and soft, fast and slow, and copy their rhythm.",
    ],
    why: "Banging two things together",
    ...S.cdc9,
  }),
  a({
    id: "basket-explore",
    title: "Treasure basket",
    brackets: ["6-9", "9-12"],
    pillar: "SENSORY_CREATIVITY",
    asset: "yarn",
    steps: [
      "Fill a low basket with 5 safe household things: a wooden spoon, a silicone cup, a fabric scarf, a large lid.",
      "Sit with them and let them choose, mouth and compare them.",
      "Stay close. Everything should be too big to fit in their mouth whole.",
    ],
    why: "Investigating shapes, sizes and textures",
    ...S.pwSensory,
  }),
  a({
    id: "hand-to-hand",
    title: "Swap hands",
    brackets: ["6-9"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "Give them a small soft ball in one hand.",
      "Offer a second toy to the same hand so they move the first one across.",
      "Name it: “this hand, now that hand”.",
    ],
    why: "Moving things from one hand to the other",
    ...S.cdc9,
  }),
  a({
    id: "name-game",
    title: "Their name, their turn",
    brackets: ["6-9", "9-12"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "teddy-bear",
    steps: [
      "Sit a little behind or beside them and call their name in a happy voice.",
      "When they turn, smile and give them a cuddle or a toy.",
      "Try from different sides of the room.",
    ],
    why: "Looking when you call their name",
    ...S.cdc9,
  }),
  a({
    id: "bubble-watch",
    title: "Bubble watching",
    brackets: ["6-9", "9-12", "12-18"],
    pillar: "SENSORY_CREATIVITY",
    asset: "bubbles",
    steps: [
      "Blow a few bubbles slowly above them.",
      "Say “up, up” and “pop” as they float and burst.",
      "Keep the bottle out of their reach.",
    ],
    why: "Following moving things near and far",
    ...S.pwSensory,
  }),
  a({
    id: "crawl-chase",
    title: "Come and get me",
    brackets: ["6-9", "9-12"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "On a clear floor, lie a short distance away with a toy.",
      "Call them over and wait while they shuffle, creep or crawl.",
      "Let them reach you, then switch places.",
    ],
    why: "Moving towards things they want",
    ...S.aapMove8to12,
  }),

  // ───────────── 9–12 months ─────────────
  a({
    id: "in-and-out",
    title: "In the cup, out of the cup",
    brackets: ["9-12", "12-18"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "puzzle-piece",
    steps: [
      "Give them a cup and three big blocks.",
      "Drop one in and say “in”, then tip it out: “out”.",
      "Let them try; they may love tipping more than filling at first.",
    ],
    why: "Putting things in a container",
    ...S.cdc12,
  }),
  a({
    id: "pat-a-cake",
    title: "Pat-a-cake",
    brackets: ["9-12", "12-18"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "birthday-cake",
    steps: [
      "Sit face to face and clap slowly while you sing.",
      "Gently help their hands clap, then pause so they can do it themselves.",
      "Add the actions they like best.",
    ],
    why: "Playing simple games with you",
    ...S.cdc12,
  }),
  a({
    id: "wave-bye",
    title: "Hello and bye-bye",
    brackets: ["9-12"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "teddy-bear",
    steps: [
      "Wave and say “bye-bye” to their teddy as it leaves the room.",
      "Bring it back with a big “hello”.",
      "Wave at the door when a parent leaves, every time.",
    ],
    why: "Waving and linking gestures with words",
    ...S.cdc12,
  }),
  a({
    id: "cruise-couch",
    title: "Cruise the couch",
    brackets: ["9-12"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "Once they pull up to stand, put a toy a step along the couch.",
      "Let them side-step holding on to reach it.",
      "Keep sharp corners padded and the floor clear.",
    ],
    why: "Pulling to stand and walking holding on",
    ...S.aapMove8to12,
  }),
  a({
    id: "pincer-picnic",
    title: "Tiny pick-ups",
    brackets: ["9-12"],
    pillar: "PHYSICAL_MOTOR",
    asset: "puzzle-piece",
    steps: [
      "At mealtime, offer a few soft, safe pieces they already eat on their tray.",
      "Let them pick them up between thumb and finger.",
      "Stay with them and keep pieces soft and small to prevent choking.",
    ],
    why: "Picking things up with thumb and pointer finger",
    ...S.cdc12,
  }),
  a({
    id: "board-book",
    title: "Board book together",
    brackets: ["9-12", "12-18"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "books",
    steps: [
      "Sit them on your lap with a chunky board book.",
      "Point to pictures and name them; let them turn the pages, even several at once.",
      "Stop when they wander off and try again later.",
    ],
    why: "Turning pages and hearing new words",
    ...S.pwComm,
  }),
  a({
    id: "point-and-name",
    title: "Point and name",
    brackets: ["9-12", "12-18"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "books",
    steps: [
      "When they point at something, name it: “bird”.",
      "Add a little more: “big bird, flying”.",
      "Point at things yourself and wait for them to look.",
    ],
    why: "Pointing and sharing attention",
    ...S.aapLang8to12,
  }),
  a({
    id: "roll-ball",
    title: "Roll the ball",
    brackets: ["9-12", "12-18"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "soccer-ball",
    steps: [
      "Sit on the floor facing them with your legs in a V.",
      "Roll a soft ball to them and say “your turn”.",
      "Wait for them to push it back, and cheer every try.",
    ],
    why: "Taking turns",
    ...S.pwPlay,
  }),
  a({
    id: "song-actions",
    title: "Action song",
    brackets: ["9-12", "12-18"],
    pillar: "SENSORY_CREATIVITY",
    asset: "musical-notes",
    steps: [
      "Sing a short song with actions, like “Row, row, row your boat”.",
      "Rock them gently in time and do the actions with them.",
      "Pause before the last word and see if they fill the gap with a sound.",
    ],
    why: "Enjoying rhythm, movement and song",
    ...S.pwSensory,
  }),

  // ───────────── 12–18 months ─────────────
  a({
    id: "stack-two",
    title: "Stack and topple",
    brackets: ["12-18"],
    pillar: "SENSORY_CREATIVITY",
    asset: "puzzle-piece",
    steps: [
      "Give them two or three big soft blocks or stacking cups.",
      "Stack two and let them knock them down.",
      "Hand them one and see if they put it on top.",
    ],
    why: "Stacking two small objects",
    ...S.cdc15,
  }),
  a({
    id: "first-steps",
    title: "Walk to me",
    brackets: ["12-18"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "Kneel a couple of steps away with open arms.",
      "Let them let go of the couch and step to you, at their pace.",
      "Barefoot on a safe floor helps them feel the ground.",
    ],
    why: "Taking steps on their own",
    ...S.cdc15,
  }),
  a({
    id: "big-scribble",
    title: "Big scribbles",
    brackets: ["12-18"],
    pillar: "SENSORY_CREATIVITY",
    asset: "artist-palette",
    steps: [
      "Tape a large sheet of paper to the floor or table.",
      "Give them one chunky, non-toxic crayon and make a mark yourself.",
      "Describe their marks: “round and round”, “up and down”.",
    ],
    why: "Scribbling and making marks",
    ...S.cdc18,
  }),
  a({
    id: "helper-chores",
    title: "Little helper",
    brackets: ["12-18"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "seedling",
    steps: [
      "Give them a cloth while you wipe a table, or a small brush while you sweep.",
      "Talk about what you are both doing.",
      "Thank them for helping, however it turned out.",
    ],
    why: "Copying you and learning everyday routines",
    ...S.cdc18,
  }),
  a({
    id: "one-step",
    title: "Fetch it",
    brackets: ["12-18"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "teddy-bear",
    steps: [
      "Ask for something close by: “Can you get your teddy?”",
      "Point the first few times, then try without pointing.",
      "Celebrate the delivery and say the word again.",
    ],
    why: "Following one-step directions",
    ...S.cdc18,
  }),
  a({
    id: "teddy-care",
    title: "Teddy needs a cuddle",
    brackets: ["12-18"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "teddy-bear",
    steps: [
      "Show them a teddy that is “sleepy” or “sad”.",
      "Give it a hug and a pat, then hand it to them.",
      "Name the feeling: “Teddy feels happy now”.",
    ],
    why: "Showing affection and naming feelings",
    ...S.cdc15,
  }),
  a({
    id: "pour-and-fill",
    title: "Bath pouring",
    brackets: ["12-18"],
    pillar: "SENSORY_CREATIVITY",
    asset: "bubbles",
    steps: [
      "At bath time, give them two plastic cups.",
      "Pour water from one to the other and let them try.",
      "Never leave them alone in or near water, even for a moment.",
    ],
    why: "Exploring water, weight and cause and effect",
    ...S.pwSensory,
  }),
  a({
    id: "dress-up-help",
    title: "Arm in the sleeve",
    brackets: ["12-18"],
    pillar: "SOCIO_EMOTIONAL",
    asset: "yarn",
    steps: [
      "When dressing them, hold the sleeve open and say “arm in”.",
      "Wait a moment so they push their own arm through.",
      "Do the same with “foot up” for trousers or socks.",
    ],
    why: "Helping you dress them",
    ...S.cdc18,
  }),
  a({
    id: "push-toy",
    title: "Push the car",
    brackets: ["12-18"],
    pillar: "PHYSICAL_MOTOR",
    asset: "soccer-ball",
    steps: [
      "Push a toy car or a sturdy box across the floor and say “vroom”.",
      "Hand it to them and watch where they take it.",
      "Roll it back and forth between you.",
    ],
    why: "Playing with toys in a simple way",
    ...S.cdc18,
  }),
  a({
    id: "words-at-meals",
    title: "Mealtime words",
    brackets: ["12-18"],
    pillar: "COGNITIVE_LANGUAGE",
    asset: "books",
    steps: [
      "Name each food as you serve it, and its colour: “yellow banana”.",
      "Offer a choice of two and wait for them to point or try a word.",
      "Repeat their word back clearly: “Ba? Banana”.",
    ],
    why: "Saying first words and asking for things",
    ...S.aapLang1y,
  }),
];

export const ACTIVITY_BY_ID = new Map(PLAY_ACTIVITIES.map((x) => [x.id, x]));

/** Activities for their bracket. */
export const activitiesFor = (bracket: Bracket) => PLAY_ACTIVITIES.filter((x) => x.brackets.includes(bracket));

/** A small, stable hash so "today's three" are the same on both parents' phones. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Three ideas for a day: seeded by the local date, so Mom and Dad see the same
 * ones, preferring ones not played in the last few days and one per pillar where
 * possible. `skip` lets a parent shuffle a card for another.
 */
export function pickForDay(bracket: Bracket, day: string, recentlyPlayed: Set<string>, count = 3, skip: string[] = []): PlayActivity[] {
  const pool = activitiesFor(bracket).filter((x) => !skip.includes(x.id));
  const order = [...pool].sort((x, y) => {
    const fx = recentlyPlayed.has(x.id) ? 1 : 0;
    const fy = recentlyPlayed.has(y.id) ? 1 : 0;
    return fx - fy || hash(day + x.id) - hash(day + y.id);
  });
  const picked: PlayActivity[] = [];
  for (const x of order) {
    if (picked.length >= count) break;
    if (!picked.some((p) => p.pillar === x.pillar)) picked.push(x);
  }
  for (const x of order) {
    if (picked.length >= count) break;
    if (!picked.includes(x)) picked.push(x);
  }
  return picked;
}
