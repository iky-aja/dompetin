import {
  startOfMonth,
  endOfMonth,
  startOfYear,
  addDays,
  addWeeks,
  addMonths,
  addYears,
  isAfter,
  format,
} from "date-fns";
import { id as localeID } from "date-fns/locale";
import type {
  Transaction,
  Wallet,
  Category,
  Budget,
  SavingsGoal,
  Recurring,
  TxType,
  Frequency,
} from "./types";
import { safeDate } from "./format";

// ============================================================
// Helper kalkulasi keuangan — sumber kebenaran: daftar transaksi
// ============================================================

export interface Range {
  start: Date;
  end: Date;
}

export function thisMonthRange(ref: Date = new Date()): Range {
  return { start: startOfMonth(ref), end: endOfMonth(ref) };
}

export function lastMonthRange(ref: Date = new Date()): Range {
  const d = addMonths(ref, -1);
  return { start: startOfMonth(d), end: endOfMonth(d) };
}

export function last3MonthsRange(ref: Date = new Date()): Range {
  return { start: startOfMonth(addMonths(ref, -2)), end: endOfMonth(ref) };
}

export function thisYearRange(ref: Date = new Date()): Range {
  return { start: startOfYear(ref), end: endOfMonth(ref) };
}

export function dateInRange(iso: string, range: Range): boolean {
  const d = safeDate(iso);
  return d >= range.start && d <= range.end;
}

/** Saldo dompet = saldo awal + semua mutasi dari transaksi */
export function walletBalance(wallet: Wallet, transactions: Transaction[]): number {
  let balance = wallet.initialBalance;
  for (const tx of transactions) {
    switch (tx.type) {
      case "income":
        if (tx.walletId === wallet.id) balance += tx.amount;
        break;
      case "expense":
        if (tx.walletId === wallet.id) balance -= tx.amount;
        break;
      case "transfer":
        if (tx.fromWalletId === wallet.id) balance -= tx.amount;
        if (tx.toWalletId === wallet.id) balance += tx.amount;
        break;
      case "savings_deposit":
        if (tx.walletId === wallet.id) balance -= tx.amount;
        break;
      case "savings_withdraw":
        if (tx.walletId === wallet.id) balance += tx.amount;
        break;
    }
  }
  return balance;
}

export function totalBalance(wallets: Wallet[], transactions: Transaction[]): number {
  return wallets.reduce((sum, w) => sum + walletBalance(w, transactions), 0);
}

export function sumByType(
  transactions: Transaction[],
  type: "income" | "expense",
  range?: Range
): number {
  return transactions
    .filter((t) => t.type === type && (!range || dateInRange(t.date, range)))
    .reduce((s, t) => s + t.amount, 0);
}

export function sumIncome(transactions: Transaction[], range?: Range): number {
  return sumByType(transactions, "income", range);
}

export function sumExpense(transactions: Transaction[], range?: Range): number {
  return sumByType(transactions, "expense", range);
}

/** Total pengeluaran per kategori dalam rentang */
export function expenseByCategory(
  transactions: Transaction[],
  range: Range,
  categories: Category[]
): Array<{ category: Category; amount: number; pct: number }> {
  const map = new Map<string, number>();
  let total = 0;
  for (const t of transactions) {
    if (t.type !== "expense" || !t.categoryId) continue;
    if (!dateInRange(t.date, range)) continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
    total += t.amount;
  }
  const out: Array<{ category: Category; amount: number; pct: number }> = [];
  for (const [catId, amount] of map) {
    const category = categories.find((c) => c.id === catId);
    if (!category) continue;
    out.push({ category, amount, pct: total ? (amount / total) * 100 : 0 });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

export function incomeByCategory(
  transactions: Transaction[],
  range: Range,
  categories: Category[]
): Array<{ category: Category; amount: number; pct: number }> {
  const map = new Map<string, number>();
  let total = 0;
  for (const t of transactions) {
    if (t.type !== "income" || !t.categoryId) continue;
    if (!dateInRange(t.date, range)) continue;
    map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
    total += t.amount;
  }
  const out: Array<{ category: Category; amount: number; pct: number }> = [];
  for (const [catId, amount] of map) {
    const category = categories.find((c) => c.id === catId);
    if (!category) continue;
    out.push({ category, amount, pct: total ? (amount / total) * 100 : 0 });
  }
  return out.sort((a, b) => b.amount - a.amount);
}

/** Pengeluaran kategori dalam bulan berjalan (untuk anggaran) */
export function budgetSpent(
  transactions: Transaction[],
  budget: Budget
): number {
  const range = thisMonthRange();
  return transactions
    .filter(
      (t) =>
        t.type === "expense" &&
        t.categoryId === budget.categoryId &&
        dateInRange(t.date, range)
    )
    .reduce((s, t) => s + t.amount, 0);
}

export type BudgetLevel = "safe" | "warn" | "over";

export function budgetLevel(spent: number, amount: number): {
  level: BudgetLevel;
  pct: number;
  remaining: number;
} {
  const pct = amount > 0 ? (spent / amount) * 100 : 0;
  const remaining = amount - spent;
  const level: BudgetLevel = pct >= 100 ? "over" : pct >= 80 ? "warn" : "safe";
  return { level, pct: Math.min(pct, 999), remaining };
}

export function goalCollected(goal: SavingsGoal): number {
  return goal.entries.reduce(
    (s, e) => s + (e.type === "deposit" ? e.amount : -e.amount),
    0
  );
}

export function goalProgress(goal: SavingsGoal): {
  collected: number;
  pct: number;
  remaining: number;
} {
  const collected = goalCollected(goal);
  const pct = goal.targetAmount > 0 ? Math.min((collected / goal.targetAmount) * 100, 100) : 0;
  return {
    collected,
    pct,
    remaining: Math.max(goal.targetAmount - collected, 0),
  };
}

/** Data bulanan income vs expense (untuk bar chart) */
export function monthlySeries(
  transactions: Transaction[],
  months: number,
  ref: Date = new Date()
): Array<{ month: string; key: string; income: number; expense: number }> {
  const out: Array<{ month: string; key: string; income: number; expense: number }> = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = addMonths(ref, -i);
    const range = thisMonthRange(d);
    const key = format(d, "yyyy-MM");
    out.push({
      month: format(d, "MMM", { locale: localeID }),
      key,
      income: sumIncome(transactions, range),
      expense: sumExpense(transactions, range),
    });
  }
  return out;
}

// Tanggal jadwal transaksi berulang
export function nextFrequencyDate(date: Date, freq: Frequency): Date {
  switch (freq) {
    case "daily":
      return addDays(date, 1);
    case "weekly":
      return addWeeks(date, 1);
    case "monthly":
      return addMonths(date, 1);
    case "yearly":
      return addYears(date, 1);
  }
}

/** Kumpulan jatuh tempo yang harus diproses simulasi (maks 24 agar aman) */
export function dueOccurrences(rec: Recurring, today: Date): Date[] {
  if (!rec.active) return [];
  let cursor = safeDate(rec.startDate);
  const end = rec.endDate ? safeDate(rec.endDate) : null;
  const from = rec.lastProcessed ? safeDate(rec.lastProcessed) : null;
  const due: Date[] = [];
  let guard = 0;
  while (guard < 400 && due.length < 24) {
    guard++;
    if (isAfter(cursor, today)) break;
    if (end && isAfter(cursor, end)) break;
    if (!from || isAfter(cursor, from)) due.push(new Date(cursor));
    cursor = nextFrequencyDate(cursor, rec.frequency);
  }
  return due;
}

export const TX_LABEL: Record<TxType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
  savings_deposit: "Setoran Tabungan",
  savings_withdraw: "Penarikan Tabungan",
};

export function txSign(tx: Transaction): string {
  switch (tx.type) {
    case "income":
    case "savings_withdraw":
      return "+";
    case "expense":
    case "savings_deposit":
      return "-";
    case "transfer":
      return "⇄";
  }
}

/** Warna nominal per tipe transaksi (hex) */
export function txAmountColor(tx: Transaction): string {
  switch (tx.type) {
    case "income":
    case "savings_withdraw":
      return "#55B879";
    case "expense":
    case "savings_deposit":
      return "#E56C6C";
    case "transfer":
      return "#9B6EDC";
  }
}

export function groupTransactionsByDate(
  transactions: Transaction[]
): Array<{ date: string; items: Transaction[] }> {
  const map = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const key = format(safeDate(tx.date), "yyyy-MM-dd");
    const arr = map.get(key) ?? [];
    arr.push(tx);
    map.set(key, arr);
  }
  return Array.from(map.entries())
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([date, items]) => ({ date, items }));
}
