import type { Transaction, Wallet, Category, AppSettings } from "./types";
import { formatIDR, fmtDate, safeDate } from "./format";
import { TX_LABEL } from "./finance";
import { format, parseISO } from "date-fns";

// ============================================================
// Export CSV / PDF & Import CSV — berjalan sepenuhnya di client
// ============================================================

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

const CSV_HEADERS = ["Tanggal", "Tipe", "Kategori", "Keterangan", "Dompet", "Nominal", "Catatan"];

function txRow(tx: Transaction, categories: Category[], wallets: Wallet[]): string[] {
  const category = categories.find((c) => c.id === tx.categoryId);
  const wallet = wallets.find((w) => w.id === tx.walletId);
  const sign = tx.type === "income" || tx.type === "savings_withdraw" ? "" : "-";
  const amount =
    tx.type === "transfer" || tx.type === "savings_deposit" || tx.type === "savings_withdraw"
      ? String(tx.amount)
      : `${sign}${tx.amount}`;
  return [
    format(safeDate(tx.date), "yyyy-MM-dd HH:mm"),
    TX_LABEL[tx.type],
    category?.name ?? "",
    tx.description,
    wallet?.name ?? "",
    amount,
    tx.note ?? "",
  ];
}

export function exportCSV(transactions: Transaction[], categories: Category[], wallets: Wallet[]) {
  const rows = [CSV_HEADERS, ...transactions.map((t) => txRow(t, categories, wallets))];
  const csv = rows.map((r) => r.map((v) => csvEscape(v ?? "")).join(",")).join("\n");
  downloadBlob(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }), `dompetacu-transaksi-${format(new Date(), "yyyyMMdd-HHmm")}.csv`);
}

export interface ImportResult {
  count: number;
  txs: Array<Omit<Transaction, "id" | "createdAt">> | null;
  error: string | null;
}

/** Parse CSV hasil export DOMPETACU. Return transaksi siap ditambahkan ke store. */
export function parseImportCSV(
  text: string,
  categories: Category[],
  wallets: Wallet[]
): ImportResult {
  try {
    const txs: Array<Omit<Transaction, "id" | "createdAt">> = [];
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return { count: 0, txs: null, error: "File CSV kosong atau tidak memiliki data." };
    const header = splitCsvLine(lines[0]);
    if (header[0]?.toLowerCase() !== "tanggal") {
      return { count: 0, txs: null, error: "Format CSV tidak dikenali. Gunakan file hasil export DOMPETACU." };
    }
    for (let i = 1; i < lines.length; i++) {
      const cells = splitCsvLine(lines[i]);
      if (cells.length < 5) continue;
      const dateStr = cells[0];
      const typeLabel = cells[1]?.trim().toLowerCase();
      const catName = cells[2]?.trim().toLowerCase();
      const description = cells[3]?.trim() || "Transaksi impor";
      const walletName = cells[4]?.trim().toLowerCase();
      const amountRaw = cells[5]?.replace(/[^\d-]/g, "");
      const note = cells[6]?.trim() || undefined;
      if (!dateStr || !amountRaw) continue;
      const amount = Math.abs(parseInt(amountRaw, 10));
      if (!amount || isNaN(amount)) continue;

      const wallet = wallets.find((w) => w.name.toLowerCase() === walletName);
      if (!wallet) continue;
      const category = categories.find((c) => c.name.toLowerCase() === catName);
      if (!category) continue;

      const date = new Date(dateStr.replace(" ", "T"));
      const iso = isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
      const type: Transaction["type"] = typeLabel === "pemasukan" ? "income" : "expense";

      txs.push({
        type,
        amount,
        description,
        categoryId: category.id,
        walletId: wallet.id,
        date: iso,
        note,
      });
    }
    if (txs.length === 0) return { count: 0, txs: null, error: "Tidak ada baris valid yang dapat diimpor." };
    return { count: txs.length, txs, error: null };
  } catch {
    return { count: 0, txs: null, error: "Gagal membaca file CSV." };
  }
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

// ---------------- PDF ----------------

export async function exportPDF(
  transactions: Transaction[],
  categories: Category[],
  wallets: Wallet[],
  settings: AppSettings,
  userName: string
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 48;
  let y = margin;

  // Total ringkasan
  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("DOMPETACU", margin, y);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120);
  y += 18;
  doc.text("Laporan Keuangan Pribadi", margin, y);
  y += 14;
  doc.text(`Dibuat: ${fmtDate(new Date().toISOString(), "dd MMMM yyyy")} — ${userName}`, margin, y);
  y += 30;
  doc.setTextColor(20);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Ringkasan", margin, y);
  y += 18;
  doc.setFont("helvetica", "normal");
  doc.text(`Total Pemasukan: ${formatIDR(income)}`, margin, y);
  y += 16;
  doc.text(`Total Pengeluaran: ${formatIDR(expense)}`, margin, y);
  y += 16;
  doc.text(`Selisih: ${formatIDR(income - expense)}`, margin, y);
  y += 16;
  doc.text(`Jumlah Transaksi: ${transactions.length}`, margin, y);
  y += 30;

  doc.setFont("helvetica", "bold");
  doc.text("Daftar Transaksi (terbaru)", margin, y);
  y += 20;

  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text("Tanggal", margin, y);
  doc.text("Keterangan", margin + 78, y);
  doc.text("Tipe", margin + 268, y);
  doc.text("Dompet", margin + 330, y);
  doc.text("Nominal", pageW - margin - 90, y, { align: "right" });
  y += 8;
  doc.setDrawColor(230);
  doc.line(margin, y, pageW - margin, y);
  y += 14;
  doc.setTextColor(20);
  doc.setFont("helvetica", "normal");

  const sorted = [...transactions].sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const tx of sorted) {
    if (y > pageH - margin - 16) {
      doc.addPage();
      y = margin;
    }
    const cat = categories.find((c) => c.id === tx.categoryId);
    const wallet = wallets.find((w) => w.id === tx.walletId);
    doc.setTextColor(90);
    doc.text(format(safeDate(tx.date), "dd/MM/yy"), margin, y);
    doc.setTextColor(20);
    const desc = tx.description.length > 38 ? tx.description.slice(0, 36) + ".." : tx.description;
    doc.text(desc, margin + 78, y);
    doc.setTextColor(120);
    doc.text(TX_LABEL[tx.type], margin + 268, y);
    doc.text((wallet?.name ?? "").slice(0, 14), margin + 330, y);
    const sign = tx.type === "income" || tx.type === "savings_withdraw" ? "+" : "-";
    doc.text(
      `${sign}${formatIDR(tx.amount)}`,
      pageW - margin - 90,
      y,
      { align: "right" }
    );
    y += 16;
  }

  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text(
    "Dokumen ini dihasilkan otomatis oleh DOMPETACU (simulasi frontend).",
    margin,
    pageH - 20
  );

  doc.save(`dompetacu-laporan-${format(new Date(), "yyyyMMdd-HHmm")}.pdf`);
}
