import { Baby, Gem, HeartPulse, Images, Milk, Ruler, Syringe, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export const NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Baby },
  { href: "/feeding", label: "Feeding", icon: Milk },
  { href: "/growth", label: "Growth", icon: Ruler },
  { href: "/photos", label: "Photos", icon: Images },
  { href: "/keepsakes", label: "Keepsakes", icon: Gem },
  { href: "/vaccines", label: "Vaccines", icon: Syringe },
  { href: "/health", label: "Health", icon: HeartPulse },
];

export const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
