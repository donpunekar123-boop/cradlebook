import { Baby, Bell, Blocks, BriefcaseMedical, Gem, HeartPulse, Images, Milk, Ruler, Settings2, Syringe, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; hint?: string };

/** Every day: the phone dock's four tabs. */
export const DAILY: NavItem[] = [
  { href: "/", label: "Home", icon: Baby },
  { href: "/feeding", label: "Feeding", icon: Milk },
  { href: "/play", label: "Play", icon: Blocks },
  { href: "/photos", label: "Photos", icon: Images },
];

/** Every few weeks: behind More on phones. */
export const RECORDS: NavItem[] = [
  { href: "/growth", label: "Growth", icon: Ruler, hint: "Weight, length, percentiles" },
  { href: "/vaccines", label: "Vaccines", icon: Syringe, hint: "Schedule and doses" },
  { href: "/health", label: "Health", icon: HeartPulse, hint: "Temperatures, symptoms, visits" },
];

export const KEEPSAKES: NavItem = { href: "/keepsakes", label: "Keepsakes", icon: Gem, hint: "Teeth, voices, letters" };
export const EMERGENCY: NavItem = { href: "/emergency", label: "Emergency card", icon: BriefcaseMedical, hint: "Allergies, medicines, doctor" };

export const APP: NavItem[] = [
  { href: "/settings/notifications", label: "Notifications", icon: Bell },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

/** The desktop sidebar: the same pages, grouped by how often they are used. */
export const SIDEBAR_GROUPS: NavItem[][] = [
  [DAILY[0], DAILY[1], DAILY[2]],
  RECORDS,
  [DAILY[3], KEEPSAKES],
];

/** Pages reached through More on phones, longest match first. */
export const MORE_ITEMS: NavItem[] = [...RECORDS, KEEPSAKES, EMERGENCY, ...APP].sort((a, b) => b.href.length - a.href.length);

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

/** The More page you are on, if any. */
export const moreItemFor = (pathname: string) => MORE_ITEMS.find((i) => isActive(pathname, i.href)) ?? null;
