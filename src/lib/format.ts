import {
  format,
  parseISO,
  isValid,
  differenceInMinutes,
  differenceInHours,
  formatDistanceToNowStrict,
} from "date-fns";
import { id as localeID } from "date-fns/locale";

// ============================================================
// DOMPETACU — Helper format (mata uang, tanggal, teks)
// ============================================================

/** Rp250.000 */
export function formatIDR(n: number): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}Rp${new Intl.NumberFormat("id-ID").format(Math.abs(Math.round(n)))}`;
}

/** Tanpa prefix Rp, hanya 250.000 */
export function formatNumber(n: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.round(n));
}

/** Ringkas untuk chart: 1,2 jt / 250 rb */
export function formatCompactIDR(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${trimZero(abs / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `${sign}${trimZero(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${sign}${trimZero(abs / 1_000)} rb`;
  return `${sign}${formatNumber(abs)}`;
}

function trimZero(v: number): string {
  const s = v.toFixed(1).replace(".", ",");
  return s.endsWith(",0") ? s.slice(0, -2) : s;
}

/** Konversi input "50.000" -> 50000 */
export function parseAmount(input: string): number {
  const digits = input.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

/** 50000 -> "50.000" (untuk input nominal) */
export function formatAmountInput(n: number | string): string {
  const num = typeof n === "string" ? parseAmount(n) : n;
  if (!num) return "";
  return new Intl.NumberFormat("id-ID").format(num);
}

export function safeDate(iso: string | undefined | null): Date {
  if (!iso) return new Date();
  try {
    const d = parseISO(iso);
    return isValid(d) ? d : new Date(iso);
  } catch {
    return new Date();
  }
}

/** Format tanggal sesuai preferensi pengguna */
export function fmtDate(
  iso: string | undefined | null,
  pattern: "dd/MM/yyyy" | "dd MMM yyyy" | "dd MMMM yyyy" = "dd MMM yyyy"
): string {
  if (!iso) return "-";
  const map: Record<string, string> = {
    "dd/MM/yyyy": "dd/MM/yyyy",
    "dd MMM yyyy": "dd MMM yyyy",
    "dd MMMM yyyy": "dd MMMM yyyy",
  };
  return format(safeDate(iso), map[pattern] ?? "dd MMM yyyy", { locale: localeID });
}

export function fmtDateLong(iso: string | undefined | null): string {
  return fmtDate(iso, "dd MMMM yyyy");
}

export function fmtMonthYear(date: Date): string {
  return format(date, "MMMM yyyy", { locale: localeID });
}

export function fmtMonthShort(date: Date): string {
  return format(date, "MMM", { locale: localeID });
}

export function fmtTime(iso: string): string {
  return format(safeDate(iso), "HH:mm");
}

export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)} • ${format(safeDate(iso), "HH:mm")}`;
}

/** "Hari ini", "Kemarin", atau tanggal */
export function fmtDayLabel(iso: string): string {
  const d = safeDate(iso);
  const today = new Date();
  if (format(d, "yyyy-MM-dd") === format(today, "yyyy-MM-dd")) return "Hari ini";
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (format(d, "yyyy-MM-dd") === format(yesterday, "yyyy-MM-dd")) return "Kemarin";
  return format(d, "EEEE, dd MMM yyyy", { locale: localeID });
}

/** "5 mnt lalu", "2 jam lalu", "3 hr lalu", atau tanggal */
export function timeAgo(iso: string): string {
  const d = safeDate(iso);
  const mins = differenceInMinutes(new Date(), d);
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = differenceInHours(new Date(), d);
  if (hours < 24) return `${hours} jam lalu`;
  if (hours < 24 * 7) {
    const days = Math.floor(hours / 24);
    return `${days} hr lalu`;
  }
  return fmtDate(iso, "dd MMM yyyy");
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h >= 4 && h < 11) return "Selamat pagi";
  if (h >= 11 && h < 15) return "Selamat siang";
  if (h >= 15 && h < 19) return "Selamat sore";
  return "Selamat malam";
}

export function greetingName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[0] ?? name;
}

/** "hari ini" -> Senin */
export function weekdayShort(date: Date): string {
  return format(date, "EEEEEE", { locale: localeID });
}

export function relativeShort(date: Date): string {
  return formatDistanceToNowStrict(date, { locale: localeID, addSuffix: false });
}

export function pct(n: number): string {
  return `${Math.round(n)}%`;
}

/** Selisih persen a->b (b besarannya pembanding) */
export function changePct(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / Math.abs(previous)) * 100;
}
