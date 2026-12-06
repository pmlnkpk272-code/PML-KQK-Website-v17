import { GraduationCap, TrendingUp, HeartHandshake, Users, Scale, Flag, Shield, Sparkles, BookOpen, Landmark, Target, Compass, Hammer, Stethoscope, Wheat, ShieldCheck, Store, HandHeart, Palette, Factory, Route, Banknote, Building2, MapPin, BadgeCheck, Globe, Handshake, Newspaper, Ban, Vote, Mountain, Atom, IdCard, type LucideIcon } from "lucide-react";

export const ICONS: Record<string, LucideIcon> = { GraduationCap, TrendingUp, HeartHandshake, Users, Scale, Flag, Shield, Sparkles, BookOpen, Landmark, Target, Compass, Hammer, Stethoscope, Wheat, ShieldCheck, Store, HandHeart, Palette, Factory, Route, Banknote, Building2, MapPin, BadgeCheck, Globe, Handshake, Newspaper, Ban, Vote, Mountain, Atom, IdCard };
export const ICON_NAMES = Object.keys(ICONS);
export function DynamicIcon({ name, size = 22, className }: { name: string; size?: number; className?: string }) {
  const I = ICONS[name] ?? Sparkles;
  return <I size={size} className={className} aria-hidden />;
}
