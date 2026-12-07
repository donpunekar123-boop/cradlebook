/**
 * "This month's transitions": ordinary changes many babies go through around
 * their age, with a calm way to support each one. Context, never a checklist.
 * Each point paraphrases its cited CDC, AAP or Pathways.org page.
 */
import { DEV_SOURCES as S, type Source } from "@/data/dev-sources";

export type Transition = { title: string; tip: string } & Source;
export type TransitionMonth = { fromMonth: number; toMonth: number; items: Transition[] };

export const TRANSITIONS: TransitionMonth[] = [
  {
    fromMonth: 0,
    toMonth: 2,
    items: [
      {
        title: "Finding their rhythm",
        tip: "Feeds and sleep are irregular at first. Holding, rocking and talking to them when they cry does not spoil them; it helps them feel safe.",
        ...S.aapSocial0to3,
      },
      {
        title: "First social smiles",
        tip: "Somewhere in these weeks they start smiling back at faces. Smile, talk and pause so they can answer.",
        ...S.cdc2,
      },
      {
        title: "Tummy to play",
        tip: "They sleep on their back and play on their tummy, a few minutes at a time while awake and watched.",
        ...S.aapTummy,
      },
    ],
  },
  {
    fromMonth: 3,
    toMonth: 5,
    items: [
      {
        title: "Hands discovered",
        tip: "They study their hands, swing at toys and bring everything to their mouth. Offer safe, washable toys they can grip.",
        ...S.cdc4,
      },
      {
        title: "Cooing conversations",
        tip: "Their coos are their side of a conversation. Copy them and wait; the pauses matter as much as the words.",
        ...S.aapLang4to7,
      },
      {
        title: "Rolling begins",
        tip: "Once they start to roll, never leave them alone on a bed, sofa or changing table.",
        ...S.aapMove4to7,
      },
    ],
  },
  {
    fromMonth: 6,
    toMonth: 8,
    items: [
      {
        title: "Sitting practice",
        tip: "They lean on their hands to sit and wobble a lot. Sit them on the floor with cushions around and toys in front.",
        ...S.aapMove4to7,
      },
      {
        title: "Teething",
        tip: "Drooling, chewing and fussiness are common. A clean, chilled (not frozen) teething ring or a gentle gum rub can help.",
        ...S.aapTeething,
      },
      {
        title: "Starting solids",
        tip: "Around 6 months many babies show they are ready for first foods. The Feeding tab tracks readiness signs and first tastes.",
        ...S.cdc6,
      },
      {
        title: "Knowing their people",
        tip: "They know familiar faces and may grow wary of new ones. Let them watch new people from your arms first.",
        ...S.cdc6,
      },
    ],
  },
  {
    fromMonth: 9,
    toMonth: 11,
    items: [
      {
        title: "Stranger awareness",
        tip: "Being shy or clingy around strangers is expected now. Stay close and let them warm up at their own pace.",
        ...S.cdc9,
      },
      {
        title: "Missing you when you leave",
        tip: "They may cry when you go. A short, warm goodbye and returning when you say you will builds trust.",
        ...S.cdc9,
      },
      {
        title: "On the move",
        tip: "Crawling, pulling up and cruising arrive in many orders. Check the floor for small objects and secure heavy furniture.",
        ...S.aapMove8to12,
      },
      {
        title: "Object permanence",
        tip: "They now look for things that disappear. Peek-a-boo and hiding games are perfect for this stage.",
        ...S.aapCog8to12,
      },
    ],
  },
  {
    fromMonth: 12,
    toMonth: 18,
    items: [
      {
        title: "First words and gestures",
        tip: "Waving, pointing and first words come with lots of babble. Name what they point at and wait for their reply.",
        ...S.aapLang1y,
      },
      {
        title: "First steps",
        tip: "Most children take a few steps alone by 15 months and walk without holding on by 18. Barefoot on a safe floor helps them feel their balance.",
        ...S.cdc15,
      },
      {
        title: "Big feelings",
        tip: "Frustration grows faster than words. Name the feeling for them and offer comfort; it is how they learn to calm down.",
        ...S.aapEmo1y,
      },
    ],
  },
];

export function transitionsFor(ageMonths: number): TransitionMonth | null {
  return TRANSITIONS.find((t) => ageMonths >= t.fromMonth && ageMonths <= t.toMonth) ?? (ageMonths > 18 ? TRANSITIONS.at(-1)! : null);
}
