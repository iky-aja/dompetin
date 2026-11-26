"use client";

import { cn } from "@/lib/utils";
import { IconByName, softColor } from "@/lib/icons";
import type { Category } from "@/lib/types";

// ============================================================
// IconCircle & CategoryIcon — ikon bulat dengan soft background
// ============================================================

interface IconCircleProps {
  icon: string;
  color: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  sm: { wrap: "size-8", icon: "size-4" },
  md: { wrap: "size-11", icon: "size-5" },
  lg: { wrap: "size-12", icon: "size-6" },
  xl: { wrap: "size-16", icon: "size-8" },
};

export function IconCircle({ icon, color, size = "md", className }: IconCircleProps) {
  const s = SIZE_MAP[size];
  return (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-full", s.wrap, className)}
      style={{ backgroundColor: softColor(color) }}
      aria-hidden="true"
    >
      <IconByName name={icon} className={cn(s.icon)} strokeWidth={1.8} />
    </div>
  );
}

export function IconCircleColored({
  icon,
  color,
  size = "md",
  className,
}: IconCircleProps) {
  const s = SIZE_MAP[size];
  return (
    <div
      className={cn("flex shrink-0 items-center justify-center rounded-full", s.wrap, className)}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      <IconByName name={icon} className={cn(s.icon, "text-white")} strokeWidth={1.8} />
    </div>
  );
}

interface CategoryIconProps {
  category: Category | undefined;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function CategoryIcon({ category, size = "md", className }: CategoryIconProps) {
  if (!category) {
    const s = SIZE_MAP[size];
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground",
          s.wrap,
          className
        )}
        aria-hidden="true"
      >
        <IconByName name="ellipsis" className={s.icon} />
      </div>
    );
  }
  return (
    <IconCircle
      icon={category.icon}
      color={category.color}
      size={size}
      className={className}
    />
  );
}
