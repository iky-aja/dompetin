"use client";

import { memo } from "react";
import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, PiggyBank, HandCoins } from "lucide-react";
import { CategoryIcon, IconCircle } from "@/components/app/common/CategoryIcon";
import { useFinanceStore, useUiStore } from "@/lib/store";
import type { Transaction } from "@/lib/types";
import { formatIDR, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { softColor } from "@/lib/icons";

// ============================================================
// TransactionItem — baris transaksi (sesuai referensi gambar 1)
// ikon bulat soft, keterangan, tanggal • dompet, nominal kanan
// ============================================================

interface TransactionItemProps {
  tx: Transaction;
  showDate?: boolean;
  className?: string;
  dense?: boolean;
}

export const TransactionItem = memo(function TransactionItem({
  tx,
  showDate = true,
  className,
  dense,
}: TransactionItemProps) {
  const categories = useFinanceStore((s) => s.categories);
  const wallets = useFinanceStore((s) => s.wallets);
  const goals = useFinanceStore((s) => s.savingsGoals);
  const openDetail = useUiStore((s) => s.openTxDetail);

  const category = categories.find((c) => c.id === tx.categoryId);
  const goal = tx.goalId ? goals.find((g) => g.id === tx.goalId) : undefined;

  const signed =
    tx.type === "income" || tx.type === "savings_withdraw"
      ? "+"
      : tx.type === "expense" || tx.type === "savings_deposit"
        ? "-"
        : "";
  const amountColor =
    tx.type === "income" || tx.type === "savings_withdraw"
      ? "text-success"
      : tx.type === "expense" || tx.type === "savings_deposit"
        ? "text-danger"
        : "text-foreground";

  const typeLabel =
    tx.type === "income"
      ? "Pemasukan"
      : tx.type === "expense"
        ? "Pengeluaran"
        : tx.type === "transfer"
          ? "Transfer"
          : tx.type === "savings_deposit"
            ? "Setoran"
            : "Penarikan";

  const subtitle =
    tx.type === "transfer"
      ? `${wallets.find((w) => w.id === tx.fromWalletId)?.name ?? "?"} → ${wallets.find((w) => w.id === tx.toWalletId)?.name ?? "?"}`
      : `${category?.name ?? (goal?.name ?? "Tanpa kategori")}${wallets.find((w) => w.id === tx.walletId) ? ` • ${wallets.find((w) => w.id === tx.walletId)?.name}` : ""}`;

  const isIncome = tx.type === "income";
  const isExpense = tx.type === "expense";

  return (
    <button
      type="button"
      onClick={() => openDetail(tx.id)}
      className={cn(
        "flex w-full items-center gap-3 rounded-[16px] border border-border bg-card p-3 text-left transition-all hover:border-primary/25 hover:shadow-[0_4px_16px_rgba(23,25,29,0.05)] sm:p-3.5",
        dense && "rounded-[14px] p-2.5",
        className
      )}
    >
      <div className="relative shrink-0">
        {isIncome || isExpense ? (
          <div className="relative">
            <CategoryIcon category={category} size={dense ? "sm" : "md"} className={cn(dense && "size-9")} />
            <span
              className="absolute -bottom-0.5 -right-0.5 flex size-[18px] items-center justify-center rounded-full bg-card ring-1 ring-border"
              aria-hidden="true"
            >
              {isExpense ? (
                <ArrowUpRight className="size-2.5 text-danger" strokeWidth={2.4} />
              ) : (
                <ArrowDownLeft className="size-2.5 text-success" strokeWidth={2.4} />
              )}
            </span>
          </div>
        ) : tx.type === "transfer" ? (
          <IconCircle icon="wallet" color="#9B6EDC" size={dense ? "sm" : "md"} />
        ) : tx.type === "savings_deposit" ? (
          <IconCircle icon="piggy-bank" color="#55B879" size={dense ? "sm" : "md"} />
        ) : (
          <IconCircle icon="piggy-bank" color="#E9AC49" size={dense ? "sm" : "md"} />
        )}
        {tx.type === "transfer" && (
          <span className="absolute -bottom-0.5 -right-0.5 flex size-[18px] items-center justify-center rounded-full bg-card ring-1 ring-border">
            <ArrowLeftRight className="size-2.5 text-purple-500" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-semibold text-foreground", dense ? "text-[13px]" : "text-sm")}>
          {tx.description}
        </p>
        <p className={cn("mt-0.5 truncate text-xs text-muted-foreground", dense && "text-[11px]")}>
          {showDate && `${fmtDate(tx.date)} • `}
          {subtitle}
        </p>
      </div>

      <div className="shrink-0 text-right">
        <p className={cn("font-bold", dense ? "text-[13px]" : "text-sm", amountColor)}>
          {signed}
          {formatIDR(tx.amount)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{typeLabel}</p>
      </div>
    </button>
  );
});
