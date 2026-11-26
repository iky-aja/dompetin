/* eslint-disable react-hooks/static-components -- registry lookup, bukan komponen baru */
"use client";

import {
  Utensils,
  Coffee,
  ShoppingBag,
  ShoppingCart,
  Car,
  Bus,
  Fuel,
  Zap,
  Receipt,
  Home,
  Clapperboard,
  Gamepad2,
  Music,
  HeartPulse,
  Pill,
  GraduationCap,
  BookOpen,
  Plane,
  Palmtree,
  Gift,
  Smartphone,
  Laptop,
  Briefcase,
  Wallet,
  Banknote,
  CreditCard,
  Landmark,
  Coins,
  PiggyBank,
  TrendingUp,
  Target,
  Star,
  Baby,
  Dumbbell,
  Shirt,
  CircleEllipsis,
  Repeat,
  Umbrella,
  Wrench,
  Wifi,
  Sofa,
  Scissors,
  PawPrint,
  Salad,
  Cake,
  CircleDashed,
  type LucideIcon,
} from "lucide-react";

// ============================================================
// Registry ikon yang konsisten untuk kategori, dompet, & target
// ============================================================

export const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  coffee: Coffee,
  salad: Salad,
  cake: Cake,
  "shopping-bag": ShoppingBag,
  "shopping-cart": ShoppingCart,
  shirt: Shirt,
  car: Car,
  bus: Bus,
  fuel: Fuel,
  zap: Zap,
  receipt: Receipt,
  home: Home,
  sofa: Sofa,
  clapperboard: Clapperboard,
  gamepad: Gamepad2,
  music: Music,
  "heart-pulse": HeartPulse,
  pill: Pill,
  "graduation-cap": GraduationCap,
  book: BookOpen,
  plane: Plane,
  palm: Palmtree,
  umbrella: Umbrella,
  gift: Gift,
  smartphone: Smartphone,
  laptop: Laptop,
  briefcase: Briefcase,
  wallet: Wallet,
  banknote: Banknote,
  "credit-card": CreditCard,
  landmark: Landmark,
  coins: Coins,
  "piggy-bank": PiggyBank,
  trending: TrendingUp,
  target: Target,
  star: Star,
  baby: Baby,
  dumbbell: Dumbbell,
  wrench: Wrench,
  wifi: Wifi,
  scissors: Scissors,
  "paw-print": PawPrint,
  repeat: Repeat,
  ellipsis: CircleEllipsis,
};

export const ICON_KEYS = Object.keys(ICONS);

export function getIcon(name: string | undefined): LucideIcon {
  if (!name) return CircleDashed;
  return ICONS[name] ?? CircleDashed;
}

interface IconByNameProps {
  name: string | undefined;
  className?: string;
  strokeWidth?: number;
}

export function IconByName({ name, className, strokeWidth = 1.8 }: IconByNameProps) {
  const Ico = getIcon(name);
  return <Ico className={className} strokeWidth={strokeWidth} />;
}

// Palet warna resmi aplikasi
export const COLOR_PALETTE = [
  "#2589D8",
  "#55B879",
  "#E9AC49",
  "#E56C6C",
  "#9B6EDC",
  "#F2795C",
  "#4EC3C0",
  "#E88BC4",
  "#6C8AF0",
  "#7E8B99",
];

export const AVATAR_COLORS = [
  "#2589D8",
  "#55B879",
  "#E9AC49",
  "#E56C6C",
  "#9B6EDC",
  "#F2795C",
  "#4EC3C0",
  "#6C8AF0",
];

// Ikon umum untuk dompet
export const WALLET_ICON_KEYS = ["banknote", "landmark", "smartphone", "wallet", "credit-card", "coins"];

/** Warna lembut (12% alpha) untuk background ikon circle */
export function softColor(hex: string): string {
  return `${hex}1F`;
}

/** Warna lebih lembut (8% alpha) */
export function softerColor(hex: string): string {
  return `${hex}14`;
}
