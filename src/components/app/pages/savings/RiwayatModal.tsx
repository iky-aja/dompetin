"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconCircle } from "@/components/app/common/CategoryIcon";
import { useFinanceStore } from "@/lib/store";
import { formatIDR, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SavingsGoal } from "@/lib/types";

// ============================================================
// RiwayatModal — riwayat setoran & penarikan target tabungan
// ============================================================

interface RiwayatModalProps {
  goal: SavingsGoal | null;
  onClose: () => void;
}

export function RiwayatModal({ goal, onClose }: RiwayatModalProps) {
  // Selalu baca data terbaru dari store agar riwayat tetap segar
  const liveGoal = useFinanceStore((s) =>
    goal ? s.savingsGoals.find((g) => g.id === goal.id) ?? null : null
  );

  return (
    <Dialog open={!!goal} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-hidden rounded-[20px] p-6 sm:max-w-[440px]">
        {goal && (
          <HistoryList
            key={goal.id}
            goal={liveGoal ?? goal}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function HistoryList({ goal }: { goal: SavingsGoal }) {
  const entries = goal.entries;

  return (
    <div className="flex max-h-[70vh] flex-col">
      <div className="flex items-center gap-2.5">
        <IconCircle icon={goal.icon} color={goal.color} size="sm" />
        <div className="min-w-0">
          <DialogTitle className="truncate pr-8 text-lg font-bold">Riwayat Setoran</DialogTitle>
          <DialogDescription className="truncate text-[12px]">
            {goal.name} • {entries.length} transaksi
          </DialogDescription>
        </div>
      </div>

      <div className="thin-scroll mt-4 max-h-96 space-y-2 overflow-y-auto pr-1">
        {entries.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted-foreground">
            Belum ada setoran
          </p>
        ) : (
          entries.map((e) => (
            <div
              key={e.id}
              className="flex items-center gap-3 rounded-[12px] border border-border bg-card p-3"
            >
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full",
                  e.type === "deposit" ? "bg-success/15" : "bg-danger/15"
                )}
                aria-hidden="true"
              >
                {e.type === "deposit" ? (
                  <ArrowDownLeft className="size-4 text-success" strokeWidth={2.2} />
                ) : (
                  <ArrowUpRight className="size-4 text-danger" strokeWidth={2.2} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-foreground">
                  {e.type === "deposit" ? "Setoran" : "Penarikan"}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {fmtDate(e.date)}
                  {e.note ? ` • ${e.note}` : ""}
                </p>
              </div>
              <p
                className={cn(
                  "shrink-0 text-sm font-bold",
                  e.type === "deposit" ? "text-success" : "text-danger"
                )}
              >
                {e.type === "deposit" ? "+" : "-"}
                {formatIDR(e.amount)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
