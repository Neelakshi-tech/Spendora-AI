import { Clapperboard, GraduationCap, HeartPulse, Home, Receipt, Repeat, ShoppingBag, Tag, Utensils, Bus } from 'lucide-react';

const MAP = { utensils: Utensils, bus: Bus, 'graduation-cap': GraduationCap, 'shopping-bag': ShoppingBag, clapperboard: Clapperboard, receipt: Receipt, home: Home, 'heart-pulse': HeartPulse, repeat: Repeat, tag: Tag };
export const categoryIcon = (name) => MAP[name] || Tag;
