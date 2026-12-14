import {
  Award,
  BadgeCheck,
  Building2,
  CalendarDays,
  CloudLightning,
  FileText,
  HardHat,
  House,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Ruler,
  ScanLine,
  ShieldCheck,
  Siren,
  Star,
  Timer,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { BookingIconName } from "@/lib/constants/booking-options";

const ICON_MAP: Readonly<Record<BookingIconName, LucideIcon>> = {
  Siren,
  CloudLightning,
  House,
  Wrench,
  ScanLine,
  Building2,
  Layers,
  Ruler,
  HardHat,
  Phone,
  MessageSquare,
  Mail,
  ShieldCheck,
  Award,
  Star,
  Timer,
  BadgeCheck,
  FileText,
  CalendarDays,
  MapPin,
};

interface BookingIconProps {
  name: BookingIconName;
  className?: string;
  strokeWidth?: number;
}

export function BookingIcon({ name, className, strokeWidth = 1.75 }: BookingIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
