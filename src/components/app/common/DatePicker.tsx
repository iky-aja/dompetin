"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { format, addMonths, startOfMonth, getDaysInMonth, getDay, isToday } from "date-fns";
import { safeDate } from "@/lib/format";

// ============================================================
// DatePicker — kalender custom mengikuti referensi gambar 2:
// header bulan + chevron, grid hari, tombol Batal / Pilih
// ============================================================

const WEEKDAYS = ["Sa", "Sl", "Sl", "Rb", "Km", "Jm", "Sb"];

interface DatePickerProps {
  /** ISO string */
  value?: string;
  onChange: (iso: string) => void;
  placeholder?: string;
  error?: boolean;
  className?: string;
  disabledBefore?: Date;
}

export function DatePicker({ value, onChange, placeholder = "Pilih tanggal", error, className, disabledBefore }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Date>(value ? safeDate(value) : new Date());
  const [draft, setDraft] = useState<Date | null>(value ? safeDate(value) : null);

  const grid = useMemo(() => {
    const first = startOfMonth(cursor);
    const startWeekday = getDay(first); // 0=Sun..6=Sat; kita mulai Senin
    const offset = (startWeekday + 6) % 7;
    const days = getDaysInMonth(cursor);
    const cells: Array<Date | null> = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const display = value ? format(safeDate(value), "dd MMM yyyy") : "";

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setCursor(value ? safeDate(value) : new Date());
          setDraft(value ? safeDate(value) : null);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-11 w-full items-center gap-2.5 rounded-[12px] border bg-card px-3.5 text-left text-sm transition-all focus:outline-none focus:ring-[3px]",
            error
              ? "border-danger/70 focus:ring-danger/15"
              : "border-border hover:border-primary/40 focus:ring-primary/15",
            !display && "text-muted-foreground",
            className
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className={cn("flex-1 truncate", !display && "font-normal")}>
            {display || placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[292px] rounded-[16px] border-border p-4 shadow-lg" sideOffset={6}>
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setCursor((c) => addMonths(c, -1))}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="text-sm font-semibold text-foreground">{format(cursor, "MMMM yyyy")}</span>
          <button
            type="button"
            onClick={() => setCursor((c) => addMonths(c, 1))}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="mb-1.5 grid grid-cols-7">
          {WEEKDAYS.map((d, i) => (
            <div key={i} className="py-1 text-center text-[11px] font-semibold text-muted-foreground">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((d, i) => {
            if (!d) return <div key={i} />;
            const selected = draft && format(d, "yyyy-MM-dd") === format(draft, "yyyy-MM-dd");
            const today = isToday(d);
            const disabled = disabledBefore ? d < disabledBefore : false;
            return (
              <button
                key={i}
                type="button"
                disabled={disabled}
                onClick={() => setDraft(d)}
                className={cn(
                  "mx-auto flex size-9 items-center justify-center rounded-full text-[13px] font-medium transition-colors",
                  disabled && "cursor-not-allowed text-muted-foreground/40",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : today
                      ? "border border-primary/50 text-primary hover:bg-accent"
                      : "text-foreground hover:bg-secondary"
                )}
              >
                {d.getDate()}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-9 flex-1 rounded-[10px] border-border text-xs font-semibold"
            onClick={() => setOpen(false)}
          >
            Batal
          </Button>
          <Button
            size="sm"
            className="h-9 flex-1 rounded-[10px] bg-primary text-xs font-semibold"
            disabled={!draft}
            onClick={() => {
              if (draft) {
                onChange(draft.toISOString());
                setOpen(false);
              }
            }}
          >
            Pilih
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
