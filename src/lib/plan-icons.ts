import {
  Armchair,
  BadgePercent,
  CalendarClock,
  Check,
  Coffee,
  DoorClosed,
  Droplets,
  LayoutDashboard,
  LaptopMinimal,
  Projector,
  Sofa,
  Table2,
  UserRoundCog,
  Wifi,
  Zap,
  type LucideIcon,
} from "lucide-react";

export function getPlanPerkIcon(feature: unknown): LucideIcon {
  const label =
    typeof feature === "string"
      ? feature
      : feature && typeof feature === "object" && "label" in feature
        ? String(feature.label)
        : "";

  if (/vip\s+refreshments?|refreshments?|coffee|tea/i.test(label)) return Coffee;
  if (/water|drinks?/i.test(label)) return Droplets;
  if (/dedicated account manager|account manager/i.test(label)) return UserRoundCog;
  if (/customized layout|custom layout/i.test(label)) return LayoutDashboard;
  if (/flexible scheduling|flexible schedule|scheduling/i.test(label)) return CalendarClock;
  if (/volume discounts?|discounts?/i.test(label)) return BadgePercent;
  if (/adequate seating|seating/i.test(label)) return Sofa;
  if (/projectors?|presentation equipment/i.test(label)) return Projector;
  if (/private\s+space|private\s+room/i.test(label)) return DoorClosed;
  if (/private\s+table/i.test(label)) return Table2;
  if (/laptop\s+stand/i.test(label)) return LaptopMinimal;
  if (/standard\s+workspace|workspace/i.test(label)) return Armchair;
  if (/starlink|wi-?fi|internet/i.test(label)) return Wifi;
  if (/solar|power/i.test(label)) return Zap;
  return Check;
}
