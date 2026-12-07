/**
 * Developmental milestones for the Milestones tab, grouped into four pillars.
 *
 *  - Physical & motor, cognitive & language and socio-emotional items are the
 *    CDC "Learn the Signs. Act Early." checklists (2022 revision, endorsed by
 *    the AAP). CDC lists what most children (75%) do by each age, so a "not yet"
 *    is common and is never a verdict.
 *  - Sensory & creativity items are Pathways.org's sensory milestones, plus the
 *    CDC items that are about exploring with the senses or making marks.
 *
 * Wording is lightly shortened from the source; add nothing the source doesn't say.
 * Codes are stored in MilestoneProgress.milestoneCode: never rename one.
 */
import { DEV_SOURCES as S, type Pillar, type Source } from "@/data/dev-sources";

export type DevMilestone = { code: string; pillar: Pillar; byMonths: number; title: string } & Source;

const m = (code: string, pillar: Pillar, byMonths: number, title: string, src: Source): DevMilestone => ({
  code,
  pillar,
  byMonths,
  title,
  ...src,
});

const P: Pillar = "PHYSICAL_MOTOR";
const C: Pillar = "COGNITIVE_LANGUAGE";
const X: Pillar = "SENSORY_CREATIVITY";
const E: Pillar = "SOCIO_EMOTIONAL";

export const MILESTONES: DevMilestone[] = [
  // ── By 2 months ──
  m("M2_CALMS_WHEN_HELD", E, 2, "Calms down when spoken to or picked up", S.cdc2),
  m("M2_LOOKS_AT_FACE", E, 2, "Looks at your face", S.cdc2),
  m("M2_HAPPY_TO_SEE_YOU", E, 2, "Seems happy to see you when you walk up", S.cdc2),
  m("M2_SMILES_BACK", E, 2, "Smiles when you talk to or smile at them", S.cdc2),
  m("M2_MAKES_SOUNDS", C, 2, "Makes sounds other than crying", S.cdc2),
  m("M2_REACTS_TO_LOUD", C, 2, "Reacts to loud sounds", S.cdc2),
  m("M2_WATCHES_YOU_MOVE", C, 2, "Watches you as you move", S.cdc2),
  m("M2_LOOKS_AT_TOY", C, 2, "Looks at a toy for several seconds", S.cdc2),
  m("M2_HEAD_UP_TUMMY", P, 2, "Holds head up when on tummy", S.cdc2),
  m("M2_MOVES_ARMS_LEGS", P, 2, "Moves both arms and both legs", S.cdc2),
  m("M2_OPENS_HANDS", P, 2, "Opens hands briefly", S.cdc2),
  m("M2_TRACKS_TOY", X, 2, "On their back, follows a moving toy from side to side with their eyes", S.pwSensory),
  m("M2_CALMS_ROCKING", X, 2, "Calms with rocking, touching and gentle sounds", S.pwSensory),
  m("M2_ENJOYS_MOVEMENT", X, 2, "Enjoys a variety of movements", S.pwSensory),

  // ── By 4 months ──
  m("M4_SMILES_FOR_ATTENTION", E, 4, "Smiles on their own to get your attention", S.cdc4),
  m("M4_CHUCKLES", E, 4, "Chuckles when you try to make them laugh", S.cdc4),
  m("M4_KEEPS_ATTENTION", E, 4, "Looks at you, moves or makes sounds to get or keep your attention", S.cdc4),
  m("M4_COOS", C, 4, "Makes sounds like “oooo” and “aahh”", S.cdc4),
  m("M4_SOUNDS_BACK", C, 4, "Makes sounds back when you talk to them", S.cdc4),
  m("M4_TURNS_TO_VOICE", C, 4, "Turns their head towards the sound of your voice", S.cdc4),
  m("M4_OPENS_MOUTH_FEED", C, 4, "Opens their mouth when they see breast or bottle, if hungry", S.cdc4),
  m("M4_LOOKS_AT_HANDS", X, 4, "Looks at their hands with interest", S.cdc4),
  m("M4_HEAD_STEADY", P, 4, "Holds their head steady without support when held", S.cdc4),
  m("M4_HOLDS_TOY", P, 4, "Holds a toy when you put it in their hand", S.cdc4),
  m("M4_SWINGS_AT_TOYS", P, 4, "Uses their arm to swing at toys", S.cdc4),
  m("M4_HANDS_TO_MOUTH", P, 4, "Brings their hands to their mouth", S.cdc4),
  m("M4_PUSHES_ELBOWS", P, 4, "Pushes up onto elbows or forearms when on their tummy", S.cdc4),
  m("M4_REACHES_ON_BACK", X, 4, "On their back, reaches for a toy held above their chest", S.pwSensory),
  m("M4_HEAD_CENTERED", X, 4, "On their back, keeps their head centred to watch faces or toys", S.pwSensory),
  m("M4_ENJOYS_NEW_TOYS", X, 4, "Enjoys new toys or objects", S.pwSensory),

  // ── By 6 months ──
  m("M6_KNOWS_FAMILIAR", E, 6, "Knows familiar people", S.cdc6),
  m("M6_LIKES_MIRROR", E, 6, "Likes to look at themselves in a mirror", S.cdc6),
  m("M6_LAUGHS", E, 6, "Laughs", S.cdc6),
  m("M6_TAKES_TURNS_SOUNDS", C, 6, "Takes turns making sounds with you", S.cdc6),
  m("M6_RASPBERRIES", C, 6, "Blows “raspberries”", S.cdc6),
  m("M6_SQUEALS", C, 6, "Makes squealing noises", S.cdc6),
  m("M6_REACHES_FOR_TOY", C, 6, "Reaches to grab a toy they want", S.cdc6),
  m("M6_CLOSES_LIPS", C, 6, "Closes their lips to show they don’t want more food", S.cdc6),
  m("M6_MOUTHS_TO_EXPLORE", X, 6, "Puts things in their mouth to explore them", S.cdc6),
  m("M6_BOTH_HANDS_EXPLORE", X, 6, "Uses both hands to explore toys", S.pwSensory),
  m("M6_LOOKS_PEOPLE_OBJECTS", X, 6, "Looks at people and objects", S.pwSensory),
  m("M6_ROLLS_TUMMY_BACK", P, 6, "Rolls from tummy to back", S.cdc6),
  m("M6_STRAIGHT_ARMS", P, 6, "Pushes up with straight arms when on their tummy", S.cdc6),
  m("M6_LEANS_ON_HANDS", P, 6, "Leans on their hands to support themselves when sitting", S.cdc6),

  // ── By 9 months ──
  m("M9_SHY_STRANGERS", E, 9, "Is shy, clingy or fearful around strangers", S.cdc9),
  m("M9_FACIAL_EXPRESSIONS", E, 9, "Shows several facial expressions: happy, sad, angry, surprised", S.cdc9),
  m("M9_LOOKS_WHEN_CALLED", E, 9, "Looks when you call their name", S.cdc9),
  m("M9_REACTS_WHEN_YOU_LEAVE", E, 9, "Reacts when you leave: looks, reaches for you or cries", S.cdc9),
  m("M9_PEEKABOO_SMILE", E, 9, "Smiles or laughs when you play peek-a-boo", S.cdc9),
  m("M9_BABBLES", C, 9, "Makes sounds like “mamamama” and “bababababa”", S.cdc9),
  m("M9_ARMS_UP", C, 9, "Lifts their arms up to be picked up", S.cdc9),
  m("M9_LOOKS_FOR_DROPPED", C, 9, "Looks for objects when they drop out of sight", S.cdc9),
  m("M9_BANGS_TOGETHER", X, 9, "Bangs two things together", S.cdc9),
  m("M9_EXPLORES_TEXTURES", X, 9, "Investigates the shapes, sizes and textures of toys", S.pwSensory),
  m("M9_TURNS_BOARD_PAGES", X, 9, "Turns several pages of a chunky board book", S.pwSensory),
  m("M9_GETS_TO_SITTING", P, 9, "Gets to a sitting position by themselves", S.cdc9),
  m("M9_HAND_TO_HAND", P, 9, "Moves things from one hand to the other", S.cdc9),
  m("M9_RAKES_FOOD", P, 9, "Uses their fingers to “rake” food towards themselves", S.cdc9),
  m("M9_SITS_ALONE", P, 9, "Sits without support", S.cdc9),

  // ── By 12 months ──
  m("M12_PAT_A_CAKE", E, 12, "Plays games with you, like pat-a-cake", S.cdc12),
  m("M12_WAVES_BYE", C, 12, "Waves “bye-bye”", S.cdc12),
  m("M12_CALLS_PARENT", C, 12, "Calls a parent “mama”, “dada” or another special name", S.cdc12),
  m("M12_UNDERSTANDS_NO", C, 12, "Understands “no”: pauses or stops when you say it", S.cdc12),
  m("M12_IN_CONTAINER", C, 12, "Puts something in a container, like a block in a cup", S.cdc12),
  m("M12_FINDS_HIDDEN", C, 12, "Looks for things they see you hide, like a toy under a blanket", S.cdc12),
  m("M12_EXPLORES_FINGERS", X, 12, "Explores toys with their hands, fingers and mouth", S.pwSensory),
  m("M12_PULLS_TO_STAND", P, 12, "Pulls up to stand", S.cdc12),
  m("M12_CRUISES", P, 12, "Walks, holding on to furniture", S.cdc12),
  m("M12_OPEN_CUP", P, 12, "Drinks from a cup without a lid, as you hold it", S.cdc12),
  m("M12_PINCER", P, 12, "Picks things up between thumb and pointer finger", S.cdc12),

  // ── By 15 months ──
  m("M15_COPIES_CHILDREN", E, 15, "Copies other children while playing", S.cdc15),
  m("M15_SHOWS_OBJECT", E, 15, "Shows you an object they like", S.cdc15),
  m("M15_CLAPS", E, 15, "Claps when excited", S.cdc15),
  m("M15_HUGS_TOY", E, 15, "Hugs a stuffed doll or other toy", S.cdc15),
  m("M15_AFFECTION", E, 15, "Shows you affection: hugs, cuddles or kisses", S.cdc15),
  m("M15_ONE_TWO_WORDS", C, 15, "Tries to say one or two words besides “mama” or “dada”", S.cdc15),
  m("M15_LOOKS_AT_NAMED", C, 15, "Looks at a familiar object when you name it", S.cdc15),
  m("M15_GESTURE_DIRECTIONS", C, 15, "Follows directions given with both a gesture and words", S.cdc15),
  m("M15_POINTS_TO_ASK", C, 15, "Points to ask for something or to get help", S.cdc15),
  m("M15_USES_THINGS_RIGHT", C, 15, "Tries to use things the right way, like a phone, cup or book", S.cdc15),
  m("M15_STACKS_TWO", X, 15, "Stacks at least two small objects, like blocks", S.cdc15),
  m("M15_FEW_STEPS", P, 15, "Takes a few steps on their own", S.cdc15),
  m("M15_FINGER_FEEDS", P, 15, "Uses their fingers to feed themselves some food", S.cdc15),

  // ── By 18 months ──
  m("M18_CHECKS_YOU_NEAR", E, 18, "Moves away from you, but looks to make sure you are close by", S.cdc18),
  m("M18_POINTS_TO_SHOW", E, 18, "Points to show you something interesting", S.cdc18),
  m("M18_HANDS_TO_WASH", E, 18, "Puts their hands out for you to wash them", S.cdc18),
  m("M18_BOOK_PAGES", E, 18, "Looks at a few pages in a book with you", S.cdc18),
  m("M18_HELPS_DRESS", E, 18, "Helps you dress them by pushing an arm through a sleeve or lifting a foot", S.cdc18),
  m("M18_THREE_WORDS", C, 18, "Tries to say three or more words besides “mama” or “dada”", S.cdc18),
  m("M18_ONE_STEP", C, 18, "Follows one-step directions without any gestures", S.cdc18),
  m("M18_COPIES_CHORES", C, 18, "Copies you doing chores, like sweeping with a broom", S.cdc18),
  m("M18_SIMPLE_PLAY", C, 18, "Plays with toys in a simple way, like pushing a toy car", S.cdc18),
  m("M18_SCRIBBLES", X, 18, "Scribbles", S.cdc18),
  m("M18_WALKS_ALONE", P, 18, "Walks without holding on to anyone or anything", S.cdc18),
  m("M18_CUP_NO_LID", P, 18, "Drinks from a cup without a lid, and may spill sometimes", S.cdc18),
  m("M18_TRIES_SPOON", P, 18, "Tries to use a spoon", S.cdc18),
  m("M18_CLIMBS_COUCH", P, 18, "Climbs on and off a couch or chair without help", S.cdc18),
];

export const MILESTONE_BY_CODE = new Map(MILESTONES.map((x) => [x.code, x]));

/** The CDC checklist ages, in months. */
export const MILESTONE_AGES = [2, 4, 6, 9, 12, 15, 18] as const;

export const ageLabel = (months: number) => (months === 12 ? "1 year" : `${months} months`);

/**
 * The checklist to show for their age: the next CDC age they are heading towards
 * (a child of 5 months works on "by 6 months"), capped at 18 months.
 */
export function focusAge(ageMonths: number) {
  return MILESTONE_AGES.find((a) => a > ageMonths) ?? MILESTONE_AGES.at(-1)!;
}
