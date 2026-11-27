// ============================================================
// DOMPETACU — Offline Sync Queue & Resilient Network Handler
// Mengantre mutasi lokal ke localStorage saat offline / gagal koneksi,
// dan menyinkronkan ulang secara otomatis saat koneksi internet pulih.
// ============================================================

import { isSupabaseConfigured } from "./client";

const QUEUE_STORAGE_KEY = "dompetacu_pending_sync_queue";

export type SyncAction =
  | "saveTransaction"
  | "deleteTransaction"
  | "saveWallet"
  | "deleteWallet"
  | "saveCategory"
  | "deleteCategory"
  | "saveBudget"
  | "deleteBudget"
  | "saveGoal"
  | "deleteGoal"
  | "saveSavingsEntry"
  | "saveRecurring"
  | "deleteRecurring"
  | "saveNotification"
  | "markNotificationRead"
  | "clearNotifications"
  | "updateProfile";

export interface SyncTask {
  id: string;
  action: SyncAction;
  args: any[];
  timestamp: number;
  retryCount: number;
}

let isProcessing = false;

/**
 * Mengambil daftar tugas sinkronisasi yang tertunda dari localStorage.
 */
export function getPendingQueue(): SyncTask[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("[SyncQueue] Gagal membaca queue:", e);
    return [];
  }
}

/**
 * Menyimpan daftar antrean ke localStorage.
 */
function saveQueue(queue: SyncTask[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch (e) {
    console.error("[SyncQueue] Gagal menyimpan queue:", e);
  }
}

/**
 * Menambahkan tugas ke dalam antrean sinkronisasi.
 */
export function enqueueTask(action: SyncAction, args: any[]) {
  const queue = getPendingQueue();
  const task: SyncTask = {
    id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    action,
    args,
    timestamp: Date.now(),
    retryCount: 0,
  };
  queue.push(task);
  saveQueue(queue);
  console.info(`[SyncQueue] Tugas "${action}" ditambahkan ke antrean offline (total: ${queue.length})`);
}

/**
 * Memproses seluruh antrean sinkronisasi satu per satu.
 * Disuplai oleh dbService agar tidak terjadi circular import.
 */
export async function processSyncQueue(
  actionExecutor: (action: SyncAction, args: any[]) => Promise<void>
) {
  if (isProcessing) return;
  if (typeof window === "undefined") return;
  if (!navigator.onLine || !isSupabaseConfigured()) return;

  const queue = getPendingQueue();
  if (queue.length === 0) return;

  isProcessing = true;
  console.info(`[SyncQueue] Memproses ${queue.length} tugas sinkronisasi tertunda...`);

  const remainingQueue: SyncTask[] = [];

  for (const task of queue) {
    try {
      await actionExecutor(task.action, task.args);
      console.info(`[SyncQueue] Berhasil sinkronisasi tugas "${task.action}" (${task.id})`);
    } catch (err) {
      console.warn(`[SyncQueue] Gagal memproses tugas "${task.action}":`, err);
      task.retryCount += 1;
      // Jika retry kurang dari 10 kali, tetap pertahankan di antrean
      if (task.retryCount < 10) {
        remainingQueue.push(task);
      }
    }
  }

  saveQueue(remainingQueue);
  isProcessing = false;
}

/**
 * Inisialisasi event listener koneksi online/offline pada aplikasi.
 */
export function initSyncQueueListener(
  actionExecutor: (action: SyncAction, args: any[]) => Promise<void>
) {
  if (typeof window === "undefined") return () => {};

  const handleOnline = () => {
    console.info("[SyncQueue] Koneksi internet kembali aktif. Memulai sinkronisasi...");
    processSyncQueue(actionExecutor);
  };

  window.addEventListener("online", handleOnline);

  // Coba proses antrean awal jika sudah online saat startup
  if (navigator.onLine) {
    processSyncQueue(actionExecutor);
  }

  // Interval pengecekan berkala setiap 60 detik (cadangan)
  const intervalId = setInterval(() => {
    if (navigator.onLine) {
      processSyncQueue(actionExecutor);
    }
  }, 60000);

  return () => {
    window.removeEventListener("online", handleOnline);
    clearInterval(intervalId);
  };
}
