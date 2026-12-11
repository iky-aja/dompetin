"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { v4 as uuidv4 } from "uuid";
import type {
  Wallet,
  Category,
  Transaction,
  Budget,
  SavingsGoal,
  SavingsEntry,
  Recurring,
  AppNotification,
  AppSettings,
  UserProfile,
  TxType,
  AuthUser,
  ViewKey,
  NotificationType,
} from "./types";
import { budgetSpent, budgetLevel, dueOccurrences, goalProgress } from "./finance";
import { dbService } from "./supabase/service";

// ============================================================
// Kategori bawaan standar (Master Categories)
// ============================================================
export const DEFAULT_MASTER_CATEGORIES: Category[] = [
  { id: "10000000-0000-0000-0000-000000000001", name: "Makanan & Minuman", type: "expense", icon: "utensils", color: "#E9AC49", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000002", name: "Transportasi", type: "expense", icon: "car", color: "#2589D8", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000003", name: "Belanja", type: "expense", icon: "shopping-bag", color: "#9B6EDC", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000004", name: "Tagihan & Utilitas", type: "expense", icon: "receipt", color: "#E56C6C", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000005", name: "Hiburan", type: "expense", icon: "clapperboard", color: "#4EC3C0", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000006", name: "Kesehatan", type: "expense", icon: "heart-pulse", color: "#F2795C", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000007", name: "Pendidikan", type: "expense", icon: "graduation-cap", color: "#6C8AF0", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000008", name: "Rumah & Kos", type: "expense", icon: "home", color: "#7E8B99", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000009", name: "Gaji", type: "income", icon: "briefcase", color: "#55B879", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000010", name: "Freelance", type: "income", icon: "laptop", color: "#2589D8", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000011", name: "Bonus", type: "income", icon: "gift", color: "#E9AC49", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000012", name: "Investasi", type: "income", icon: "trending", color: "#4EC3C0", isDefault: true },
  { id: "10000000-0000-0000-0000-000000000013", name: "Lainnya", type: "income", icon: "ellipsis", color: "#7E8B99", isDefault: true },
];

// ============================================================
// Store keuangan utama (persist ke localStorage + sync Supabase)
// ============================================================

export const DEFAULT_SETTINGS: AppSettings = {
  currency: "IDR",
  dateFormat: "dd MMM yyyy",
  theme: "light",
  showBalance: true,
  notifBudget: true,
  notifRecurring: true,
  notifSavings: true,
};

function uid(_prefix?: string): string {
  return uuidv4();
}

function getActiveUserId(): string | null {
  return useAuthStore.getState().userId;
}

export interface NewTransactionInput {
  type: TxType;
  amount: number;
  description: string;
  categoryId?: string;
  walletId: string;
  fromWalletId?: string;
  toWalletId?: string;
  date: string;
  note?: string;
  attachment?: string;
  goalId?: string;
}

interface FinanceState {
  user: UserProfile | null;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  recurrings: Recurring[];
  notifications: AppNotification[];
  settings: AppSettings;
  seeded: boolean;
  isSyncing: boolean;
  hasSynced: boolean;
  syncError: string | null;

  // data
  loadFromSupabase: (userId: string) => Promise<boolean>;
  clearAllData: () => void;
  setUser: (user: UserProfile | null) => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;

  // transaksi
  addTransaction: (input: NewTransactionInput) => Transaction;
  updateTransaction: (id: string, patch: Partial<NewTransactionInput>) => void;
  deleteTransaction: (id: string) => void;

  // dompet
  addWallet: (input: Omit<Wallet, "id" | "createdAt">) => void;
  updateWallet: (id: string, patch: Partial<Omit<Wallet, "id" | "createdAt">>) => void;
  deleteWallet: (id: string) => void;

  // transfer
  transfer: (fromWalletId: string, toWalletId: string, amount: number, date: string, note?: string) => void;

  // anggaran
  addBudget: (categoryId: string, amount: number) => void;
  updateBudget: (id: string, patch: Partial<Pick<Budget, "categoryId" | "amount">>) => void;
  deleteBudget: (id: string) => void;

  // target tabungan
  addGoal: (input: Omit<SavingsGoal, "id" | "createdAt" | "entries" | "reachedNotified">) => void;
  updateGoal: (id: string, patch: Partial<Pick<SavingsGoal, "name" | "targetAmount" | "icon" | "color" | "deadline">>) => void;
  deleteGoal: (id: string) => void;
  depositGoal: (goalId: string, amount: number, walletId: string | undefined, date: string, note?: string) => void;
  withdrawGoal: (goalId: string, amount: number, walletId: string | undefined, date: string, note?: string) => void;

  // transaksi berulang
  addRecurring: (input: Omit<Recurring, "id" | "createdAt" | "lastProcessed">) => void;
  updateRecurring: (id: string, patch: Partial<Omit<Recurring, "id" | "createdAt">>) => void;
  deleteRecurring: (id: string) => void;
  processDueRecurrings: () => number;

  // kategori
  addCategory: (input: Omit<Category, "id" | "isDefault">) => void;
  updateCategory: (id: string, patch: Partial<Pick<Category, "name" | "icon" | "color">>) => void;
  deleteCategory: (id: string) => string | null;

  // notifikasi
  pushNotification: (type: NotificationType, title: string, message: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearNotifications: () => void;
}

export const useFinanceStore = create<FinanceState>()(
  persist(
    (set, get) => ({
      user: null,
      wallets: [],
      categories: [],
      transactions: [],
      budgets: [],
      savingsGoals: [],
      recurrings: [],
      notifications: [],
      settings: DEFAULT_SETTINGS,
      seeded: false,
      isSyncing: false,
      hasSynced: false,
      syncError: null,

      loadFromSupabase: async (userId: string) => {
        set({ isSyncing: true, syncError: null });
        try {
          const res = await dbService.fetchFullUserData(userId);
          if (!res) return false;

          let loadedCategories = res.categories;
          // Fallback jika belum ada kategori bawaan di Supabase
          if (loadedCategories.length === 0) {
            loadedCategories = DEFAULT_MASTER_CATEGORIES;
          }

          set({
            user: res.user ? { ...res.user, email: useAuthStore.getState().sessionEmail || "" } : get().user,
            settings: { ...get().settings, ...res.settingsPatch },
            wallets: res.wallets,
            categories: loadedCategories,
            transactions: res.transactions,
            budgets: res.budgets,
            savingsGoals: res.savingsGoals,
            recurrings: res.recurrings,
            notifications: res.notifications,
            seeded: true,
          });

          // Jika user baru belum punya dompet sama sekali, buatkan dompet awal "Tunai"
          if (res.wallets.length === 0) {
            get().addWallet({
              name: "Tunai",
              type: "cash",
              icon: "banknote",
              color: "#55B879",
              initialBalance: 0,
            });
          }

          return true;
        } catch (err) {
          console.error("Gagal sinkronisasi data dari Supabase:", err);
          set({ syncError: "Gagal menyinkronkan data terbaru." });
          return false;
        } finally {
          set({ isSyncing: false, hasSynced: true });
        }
      },

      clearAllData: () => {
        set({
          wallets: [],
          categories: [],
          transactions: [],
          budgets: [],
          savingsGoals: [],
          recurrings: [],
          notifications: [],
          seeded: true,
          hasSynced: false,
          syncError: null,
        });
      },

      setUser: (user) => set({ user }),
      updateUser: (patch) => {
        set((s) => ({ user: s.user ? { ...s.user, ...patch } : s.user }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.updateProfile(uidUser, patch).catch(console.error);
        }
      },
      updateSettings: (patch) => {
        set((s) => ({ settings: { ...s.settings, ...patch } }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.updateProfile(uidUser, {}, patch).catch(console.error);
        }
      },

      addTransaction: (input) => {
        const tx: Transaction = { ...input, id: uid("tx"), createdAt: new Date().toISOString() };
        set((s) => ({ transactions: [tx, ...s.transactions] }));

        // Sync Supabase
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveTransaction(tx, uidUser).catch(console.error);
        }

        // Efek samping: notifikasi anggaran
        const state = get();
        if (input.type === "expense" && input.categoryId && state.settings.notifBudget) {
          const budget = state.budgets.find((b) => b.categoryId === input.categoryId);
          if (budget) {
            const before = budgetSpent(
              state.transactions.filter((t) => t.id !== tx.id),
              budget
            );
            const after = budgetSpent(state.transactions, budget);
            const beforeLvl = budgetLevel(before, budget.amount);
            const afterLvl = budgetLevel(after, budget.amount);
            const category = state.categories.find((c) => c.id === budget.categoryId);
            if (beforeLvl.level === "safe" && afterLvl.level === "warn") {
              state.pushNotification(
                "budget",
                "Anggaran hampir habis",
                `Penggunaan anggaran ${category?.name ?? "kategori"} telah mencapai 80%.`
              );
            } else if (afterLvl.level === "over" && beforeLvl.level !== "over") {
              state.pushNotification(
                "budget",
                "Anggaran terlampaui",
                `Anggaran ${category?.name ?? "kategori"} sudah melebihi batas bulan ini.`
              );
            }
          }
        }
        return tx;
      },

      updateTransaction: (id, patch) => {
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }));
        const updated = get().transactions.find((t) => t.id === id);
        const uidUser = getActiveUserId();
        if (updated && uidUser) {
          dbService.saveTransaction(updated, uidUser).catch(console.error);
        }
      },

      deleteTransaction: (id) => {
        set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.deleteTransaction(id).catch(console.error);
        }
      },

      addWallet: (input) => {
        const w: Wallet = { ...input, id: uid("w"), createdAt: new Date().toISOString() };
        set((s) => ({
          wallets: [...s.wallets, w],
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveWallet(w, uidUser).catch(console.error);
        }
      },

      updateWallet: (id, patch) => {
        set((s) => ({
          wallets: s.wallets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        }));
        const updated = get().wallets.find((w) => w.id === id);
        const uidUser = getActiveUserId();
        if (updated && uidUser) {
          dbService.saveWallet(updated, uidUser).catch(console.error);
        }
      },

      deleteWallet: (id) => {
        set((s) => ({
          wallets: s.wallets.filter((w) => w.id !== id),
          transactions: s.transactions.filter(
            (t) =>
              t.walletId !== id && t.fromWalletId !== id && t.toWalletId !== id
          ),
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.deleteWallet(id).catch(console.error);
        }
      },

      transfer: (fromWalletId, toWalletId, amount, date, note) => {
        get().addTransaction({
          type: "transfer",
          amount,
          description: note?.trim() || "Transfer antar dompet",
          walletId: fromWalletId,
          fromWalletId,
          toWalletId,
          date,
          note,
        });
      },

      addBudget: (categoryId, amount) => {
        const b: Budget = { id: uid("b"), categoryId, amount, period: "monthly", createdAt: new Date().toISOString() };
        set((s) => ({
          budgets: [...s.budgets, b],
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveBudget(b, uidUser).catch(console.error);
        }
      },

      updateBudget: (id, patch) => {
        set((s) => ({
          budgets: s.budgets.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        }));
        const updated = get().budgets.find((b) => b.id === id);
        const uidUser = getActiveUserId();
        if (updated && uidUser) {
          dbService.saveBudget(updated, uidUser).catch(console.error);
        }
      },

      deleteBudget: (id) => {
        set((s) => ({ budgets: s.budgets.filter((b) => b.id !== id) }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.deleteBudget(id).catch(console.error);
        }
      },

      addGoal: (input) => {
        const g: SavingsGoal = { ...input, id: uid("g"), createdAt: new Date().toISOString(), entries: [], reachedNotified: false };
        set((s) => ({
          savingsGoals: [...s.savingsGoals, g],
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveGoal(g, uidUser).catch(console.error);
        }
      },

      updateGoal: (id, patch) => {
        set((s) => ({
          savingsGoals: s.savingsGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
        }));
        const updated = get().savingsGoals.find((g) => g.id === id);
        const uidUser = getActiveUserId();
        if (updated && uidUser) {
          dbService.saveGoal(updated, uidUser).catch(console.error);
        }
      },

      deleteGoal: (id) => {
        set((s) => ({
          savingsGoals: s.savingsGoals.filter((g) => g.id !== id),
          transactions: s.transactions.filter((t) => t.goalId !== id),
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.deleteGoal(id).catch(console.error);
        }
      },

      depositGoal: (goalId, amount, walletId, date, note) => {
        const state = get();
        const goal = state.savingsGoals.find((g) => g.id === goalId);
        if (!goal) return;
        const entry: SavingsEntry = { id: uid("e"), goalId, type: "deposit", amount, date, walletId, note };
        set((s) => ({
          savingsGoals: s.savingsGoals.map((g) =>
            g.id === goalId
              ? {
                  ...g,
                  entries: [entry, ...g.entries],
                }
              : g
          ),
        }));

        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveSavingsEntry(entry).catch(console.error);
        }

        if (walletId) {
          get().addTransaction({
            type: "savings_deposit",
            amount,
            description: `Setoran ${goal.name}`,
            walletId,
            date,
            note,
            goalId,
          });
        }
        const after = get();
        const updated = after.savingsGoals.find((g) => g.id === goalId);
        if (updated && after.settings.notifSavings) {
          const prog = goalProgress(updated);
          if (prog.pct >= 100 && !updated.reachedNotified) {
            after.pushNotification(
              "savings",
              "Target tabungan tercapai",
              `Selamat! Target "${updated.name}" telah tercapai.`
            );
            set((s) => ({
              savingsGoals: s.savingsGoals.map((g) =>
                g.id === goalId ? { ...g, reachedNotified: true } : g
              ),
            }));
          }
        }
      },

      withdrawGoal: (goalId, amount, walletId, date, note) => {
        const state = get();
        const goal = state.savingsGoals.find((g) => g.id === goalId);
        if (!goal) return;
        const entry: SavingsEntry = { id: uid("e"), goalId, type: "withdraw", amount, date, walletId, note };
        set((s) => ({
          savingsGoals: s.savingsGoals.map((g) =>
            g.id === goalId
              ? {
                  ...g,
                  entries: [entry, ...g.entries],
                }
              : g
          ),
        }));

        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveSavingsEntry(entry).catch(console.error);
        }

        if (walletId) {
          get().addTransaction({
            type: "savings_withdraw",
            amount,
            description: `Penarikan ${goal.name}`,
            walletId,
            date,
            note,
            goalId,
          });
        }
        set((s) => ({
          savingsGoals: s.savingsGoals.map((g) =>
            g.id === goalId ? { ...g, reachedNotified: false } : g
          ),
        }));
      },

      addRecurring: (input) => {
        const rec: Recurring = { ...input, id: uid("r"), createdAt: new Date().toISOString() };
        set((s) => ({
          recurrings: [...s.recurrings, rec],
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveRecurring(rec, uidUser).catch(console.error);
        }
      },

      updateRecurring: (id, patch) => {
        set((s) => ({
          recurrings: s.recurrings.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        }));
        const updated = get().recurrings.find((r) => r.id === id);
        const uidUser = getActiveUserId();
        if (updated && uidUser) {
          dbService.saveRecurring(updated, uidUser).catch(console.error);
        }
      },

      deleteRecurring: (id) => {
        set((s) => ({ recurrings: s.recurrings.filter((r) => r.id !== id) }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.deleteRecurring(id).catch(console.error);
        }
      },

      processDueRecurrings: () => {
        const state = get();
        const today = new Date();
        let created = 0;
        const newTx: Transaction[] = [];
        const updatedRecs: Recurring[] = [];
        for (const rec of state.recurrings) {
          const due = dueOccurrences(rec, today);
          for (const d of due) {
            newTx.push({
              id: uid("tx"),
              type: rec.type as TxType,
              amount: rec.amount,
              description: rec.description,
              categoryId: rec.categoryId,
              walletId: rec.walletId,
              date: d.toISOString(),
              note: "Diproses otomatis (transaksi berulang)",
              createdAt: new Date().toISOString(),
            });
            created++;
          }
          if (due.length > 0) {
            updatedRecs.push({ ...rec, lastProcessed: today.toISOString() });
          }
        }
        if (created > 0) {
          set((s) => ({
            transactions: [...newTx, ...s.transactions],
            recurrings: s.recurrings.map((r) => {
              const u = updatedRecs.find((x) => x.id === r.id);
              return u ?? r;
            }),
          }));

          const uidUser = getActiveUserId();
          if (uidUser) {
            for (const tx of newTx) {
              dbService.saveTransaction(tx, uidUser).catch(console.error);
            }
            for (const ur of updatedRecs) {
              dbService.saveRecurring(ur, uidUser).catch(console.error);
            }
          }

          if (state.settings.notifRecurring) {
            get().pushNotification(
              "recurring",
              "Transaksi berulang diproses",
              `${created} transaksi berulang telah ditambahkan oleh sistem.`
            );
          }
        }
        return created;
      },

      addCategory: (input) => {
        const c: Category = { ...input, id: uid("c"), isDefault: false };
        set((s) => ({
          categories: [...s.categories, c],
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveCategory(c, uidUser).catch(console.error);
        }
      },

      updateCategory: (id, patch) => {
        set((s) => ({
          categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }));
        const updated = get().categories.find((c) => c.id === id);
        const uidUser = getActiveUserId();
        if (updated && uidUser) {
          dbService.saveCategory(updated, uidUser).catch(console.error);
        }
      },

      deleteCategory: (id) => {
        const cat = get().categories.find((c) => c.id === id);
        if (cat?.isDefault) return "Kategori bawaan sistem tidak dapat dihapus.";
        const used = get().transactions.some((t) => t.categoryId === id);
        if (used) return "Kategori tidak dapat dihapus karena masih digunakan oleh transaksi.";
        const usedBudget = get().budgets.some((b) => b.categoryId === id);
        if (usedBudget) return "Kategori tidak dapat dihapus karena masih dipakai pada anggaran.";
        const usedRec = get().recurrings.some((r) => r.categoryId === id);
        if (usedRec) return "Kategori tidak dapat dihapus karena masih dipakai pada transaksi berulang.";
        set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.deleteCategory(id).catch(console.error);
        }
        return null;
      },

      pushNotification: (type, title, message) => {
        const notif: AppNotification = { id: uid("n"), type, title, message, date: new Date().toISOString(), read: false };
        set((s) => ({
          notifications: [notif, ...s.notifications].slice(0, 60),
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.saveNotification(notif, uidUser).catch(console.error);
        }
      },

      markNotificationRead: (id) => {
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        }));
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.markNotificationRead(id).catch(console.error);
        }
      },

      markAllNotificationsRead: () => {
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
      },

      deleteNotification: (id) =>
        set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

      clearNotifications: () => {
        set({ notifications: [] });
        const uidUser = getActiveUserId();
        if (uidUser) {
          dbService.clearNotifications(uidUser).catch(console.error);
        }
      },
    }),
    {
      name: "dompetacu-finance",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => {
        const { isSyncing: _s, hasSynced: _h, syncError: _e, ...persisted } = state;
        return persisted as FinanceState;
      },
    }
  )
);

// ============================================================
// Store autentikasi (mendukung Supabase Auth + akun lokal)
// ============================================================

interface AuthState {
  users: AuthUser[];
  sessionEmail: string | null;
  userId: string | null;
  pendingResetEmail: string | null;
  setSession: (email: string | null, userId: string | null) => void;
  register: (name: string, email: string, password: string) => string | null;
  login: (email: string, password: string) => string | null;
  logout: () => void;
  requestPasswordReset: (email: string) => string | null;
  resetPassword: (newPassword: string) => string | null;
  clearPendingReset: () => void;
  changePassword: (email: string, currentPassword: string, newPassword: string) => string | null;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      users: [],
      sessionEmail: null,
      userId: null,
      pendingResetEmail: null,

      setSession: (email, userId) => set({ sessionEmail: email, userId }),

      register: (name, email, password) => {
        const normalized = email.trim().toLowerCase();
        if (get().users.some((u) => u.email === normalized)) {
          return "Email sudah terdaftar. Gunakan email lain.";
        }
        set((s) => ({
          users: [...s.users, { name: name.trim(), email: normalized, password }],
          sessionEmail: normalized,
        }));
        return null;
      },

      login: (email, password) => {
        const normalized = email.trim().toLowerCase();
        const user = get().users.find((u) => u.email === normalized);
        if (!user) return "Email tidak ditemukan.";
        if (user.password !== password) return "Password salah. Coba lagi.";
        set({ sessionEmail: normalized, userId: null });
        return null;
      },

      logout: () => set({ sessionEmail: null, userId: null }),

      requestPasswordReset: (email) => {
        const normalized = email.trim().toLowerCase();
        if (!get().users.some((u) => u.email === normalized)) {
          return "Email tidak terdaftar.";
        }
        set({ pendingResetEmail: normalized });
        return null;
      },

      resetPassword: (newPassword) => {
        const email = get().pendingResetEmail;
        if (!email) return "Sesi reset tidak valid.";
        set((s) => ({
          users: s.users.map((u) => (u.email === email ? { ...u, password: newPassword } : u)),
          pendingResetEmail: null,
        }));
        return null;
      },

      clearPendingReset: () => set({ pendingResetEmail: null }),

      changePassword: (email, currentPassword, newPassword) => {
        const normalized = email.trim().toLowerCase();
        const user = get().users.find((u) => u.email === normalized);
        if (!user) return "Akun tidak ditemukan.";
        if (user.password !== currentPassword) return "Password saat ini salah.";
        set((s) => ({
          users: s.users.map((u) => (u.email === normalized ? { ...u, password: newPassword } : u)),
        }));
        return null;
      },
    }),
    {
      name: "dompetacu-auth",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    }
  )
);

// ============================================================
// Store UI (modal global, view aktif, drawer)
// ============================================================

interface UiState {
  view: ViewKey;
  sidebarOpen: boolean;
  txModal: { open: boolean; type: "income" | "expense"; editing: Transaction | null };
  transferModal: { open: boolean; editing: Transaction | null };
  txDetail: { open: boolean; txId: string | null };

  setView: (v: ViewKey) => void;
  setSidebarOpen: (open: boolean) => void;

  openTxModal: (opts?: { type?: "income" | "expense"; editing?: Transaction }) => void;
  closeTxModal: () => void;
  openTransferModal: (opts?: { editing?: Transaction }) => void;
  closeTransferModal: () => void;
  openTxDetail: (txId: string) => void;
  closeTxDetail: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      view: "dashboard",
      sidebarOpen: false,
      txModal: { open: false, type: "expense", editing: null },
      transferModal: { open: false, editing: null },
      txDetail: { open: false, txId: null },

      setView: (view) => set({ view, sidebarOpen: false }),
      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),

      openTxModal: (opts) =>
        set({
          txModal: {
            open: true,
            type: opts?.type ?? "expense",
            editing: opts?.editing ?? null,
          },
        }),
      closeTxModal: () => set({ txModal: { open: false, type: "expense", editing: null } }),
      openTransferModal: (opts) =>
        set({ transferModal: { open: true, editing: opts?.editing ?? null } }),
      closeTransferModal: () => set({ transferModal: { open: false, editing: null } }),
      openTxDetail: (txId) => set({ txDetail: { open: true, txId } }),
      closeTxDetail: () => set({ txDetail: { open: false, txId: null } }),
    }),
    {
      name: "dompetacu-ui",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s) => ({ view: s.view }) as UiState,
    }
  )
);

// Helper ambil transaksi berdasarkan id
export function useTxById(txId: string | null): Transaction | null {
  return useFinanceStore((s) =>
    txId ? s.transactions.find((t) => t.id === txId) ?? null : null
  );
}
