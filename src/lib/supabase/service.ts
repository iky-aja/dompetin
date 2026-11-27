// ============================================================
// DOMPETACU — Supabase Service Layer
// Menangani autentikasi, sinkronisasi CRUD data, dan storage
// ============================================================

import { createClient, isSupabaseConfigured } from "./client";
import { enqueueTask, initSyncQueueListener, type SyncAction } from "./sync-queue";
import type {
  Wallet,
  Category,
  Transaction,
  Budget,
  SavingsGoal,
  SavingsEntry,
  Recurring,
  AppNotification,
  UserProfile,
  AppSettings,
} from "../types";

// ============================================================
// 1. AUTENTIKASI SERVICE
// ============================================================

export const authService = {
  async getSession() {
    if (!isSupabaseConfigured()) return null;
    const supabase = createClient();
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return null;
    return data.session;
  },

  async getUser() {
    if (!isSupabaseConfigured()) return null;
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  async signIn(email: string, password: string): Promise<{ user: any; error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { user: null, error: "Supabase belum dikonfigurasi di .env.local" };
    }
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        return { user: null, error: "Email atau password salah." };
      }
      if (error.message.includes("Email not confirmed")) {
        return { user: null, error: "Email belum dikonfirmasi. Periksa kotak masuk/spam email Anda." };
      }
      return { user: null, error: error.message };
    }
    return { user: data.user, error: null };
  },

  async signUp(email: string, password: string, name: string): Promise<{ user: any; error: string | null; needsEmailConfirmation?: boolean }> {
    if (!isSupabaseConfigured()) {
      return { user: null, error: "Supabase belum dikonfigurasi di .env.local" };
    }
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          name: name.trim(),
        },
      },
    });
    if (error) {
      if (error.message.includes("already registered")) {
        return { user: null, error: "Email sudah terdaftar. Gunakan email lain atau silakan login." };
      }
      return { user: null, error: error.message };
    }

    const needsEmailConfirmation = !data.session;
    return { user: data.user, error: null, needsEmailConfirmation };
  },

  async signInWithGoogle(): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { error: "Supabase belum dikonfigurasi." };
    }
    const supabase = createClient();
    const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : "";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });
    if (error) return { error: error.message };
    return { error: null };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
  },

  async resetPassword(email: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { error: "Supabase belum dikonfigurasi." };
    }
    const supabase = createClient();
    const redirectUrl = typeof window !== "undefined" ? `${window.location.origin}` : "";
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: redirectUrl,
    });
    if (error) return { error: error.message };
    return { error: null };
  },

  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { error: "Supabase belum dikonfigurasi." };
    }
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) return { error: error.message };
    return { error: null };
  },
};

// ============================================================
// 2. DATABASE & SINKRONISASI SERVICE
// ============================================================

export async function executeRawAction(action: SyncAction, args: any[]): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = createClient();

  switch (action) {
    case "saveWallet": {
      const [wallet, userId] = args;
      const { error } = await supabase.from("wallets").upsert({
        id: wallet.id,
        user_id: userId,
        name: wallet.name,
        type: wallet.type,
        icon: wallet.icon,
        color: wallet.color,
        initial_balance: wallet.initialBalance,
        created_at: wallet.createdAt,
      });
      if (error) throw error;
      break;
    }
    case "deleteWallet": {
      const [id] = args;
      const { error } = await supabase.from("wallets").delete().eq("id", id);
      if (error) throw error;
      break;
    }
    case "saveCategory": {
      const [cat, userId] = args;
      const { error } = await supabase.from("categories").upsert({
        id: cat.id,
        user_id: userId,
        name: cat.name,
        type: cat.type,
        icon: cat.icon,
        color: cat.color,
        is_default: cat.isDefault,
      });
      if (error) throw error;
      break;
    }
    case "deleteCategory": {
      const [id] = args;
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
      break;
    }
    case "saveTransaction": {
      const [tx, userId] = args;
      const { error } = await supabase.from("transactions").upsert({
        id: tx.id,
        user_id: userId,
        wallet_id: tx.walletId,
        category_id: tx.categoryId || null,
        from_wallet_id: tx.fromWalletId || null,
        to_wallet_id: tx.toWalletId || null,
        goal_id: tx.goalId || null,
        type: tx.type,
        amount: tx.amount,
        description: tx.description,
        date: tx.date,
        note: tx.note || null,
        attachment_url: tx.attachment || null,
        created_at: tx.createdAt,
      });
      if (error) throw error;
      break;
    }
    case "deleteTransaction": {
      const [id] = args;
      const { error } = await supabase.from("transactions").delete().eq("id", id);
      if (error) throw error;
      break;
    }
    case "saveBudget": {
      const [b, userId] = args;
      const { error } = await supabase.from("budgets").upsert({
        id: b.id,
        user_id: userId,
        category_id: b.categoryId,
        amount: b.amount,
        period: b.period,
        created_at: b.createdAt,
      });
      if (error) throw error;
      break;
    }
    case "deleteBudget": {
      const [id] = args;
      const { error } = await supabase.from("budgets").delete().eq("id", id);
      if (error) throw error;
      break;
    }
    case "saveGoal": {
      const [goal, userId] = args;
      const { error } = await supabase.from("savings_goals").upsert({
        id: goal.id,
        user_id: userId,
        name: goal.name,
        target_amount: goal.targetAmount,
        icon: goal.icon,
        color: goal.color,
        deadline: goal.deadline,
        created_at: goal.createdAt,
      });
      if (error) throw error;
      break;
    }
    case "deleteGoal": {
      const [id] = args;
      const { error } = await supabase.from("savings_goals").delete().eq("id", id);
      if (error) throw error;
      break;
    }
    case "saveSavingsEntry": {
      const [entry] = args;
      const { error } = await supabase.from("savings_entries").upsert({
        id: entry.id,
        goal_id: entry.goalId,
        wallet_id: entry.walletId || null,
        type: entry.type,
        amount: entry.amount,
        date: entry.date,
        note: entry.note || null,
      });
      if (error) throw error;
      break;
    }
    case "saveRecurring": {
      const [rec, userId] = args;
      const { error } = await supabase.from("recurrings").upsert({
        id: rec.id,
        user_id: userId,
        wallet_id: rec.walletId,
        category_id: rec.categoryId || null,
        type: rec.type,
        amount: rec.amount,
        description: rec.description,
        frequency: rec.frequency,
        active: rec.active,
        last_processed: rec.lastProcessed || null,
        created_at: rec.createdAt,
      });
      if (error) throw error;
      break;
    }
    case "deleteRecurring": {
      const [id] = args;
      const { error } = await supabase.from("recurrings").delete().eq("id", id);
      if (error) throw error;
      break;
    }
    case "saveNotification": {
      const [n, userId] = args;
      const { error } = await supabase.from("notifications").upsert({
        id: n.id,
        user_id: userId,
        type: n.type,
        title: n.title,
        message: n.message,
        read: n.read,
        created_at: n.date,
      });
      if (error) throw error;
      break;
    }
    case "markNotificationRead": {
      const [id] = args;
      const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
      if (error) throw error;
      break;
    }
    case "clearNotifications": {
      const [userId] = args;
      const { error } = await supabase.from("notifications").delete().eq("user_id", userId);
      if (error) throw error;
      break;
    }
    case "updateProfile": {
      const [userId, patch, settings] = args;
      const updateObj: Record<string, any> = {};
      if (patch?.name) updateObj.name = patch.name;
      if (patch?.avatarColor) updateObj.avatar_color = patch.avatarColor;
      if (settings) {
        if (settings.currency) updateObj.currency = settings.currency;
        if (settings.dateFormat) updateObj.date_format = settings.dateFormat;
        if (settings.showBalance !== undefined) updateObj.show_balance = settings.showBalance;
        if (settings.notifBudget !== undefined) updateObj.notif_budget = settings.notifBudget;
        if (settings.notifRecurring !== undefined) updateObj.notif_recurring = settings.notifRecurring;
        if (settings.notifSavings !== undefined) updateObj.notif_savings = settings.notifSavings;
      }
      if (Object.keys(updateObj).length > 0) {
        const { error } = await supabase.from("profiles").update(updateObj).eq("id", userId);
        if (error) throw error;
      }
      break;
    }
  }
}

async function runWithOfflineQueue(action: SyncAction, args: any[]): Promise<void> {
  if (!isSupabaseConfigured()) return;
  if (typeof window !== "undefined" && !navigator.onLine) {
    enqueueTask(action, args);
    return;
  }
  try {
    await executeRawAction(action, args);
  } catch (err) {
    console.warn(`[dbService] Gagal menjalankan ${action}, dialihkan ke antrean offline:`, err);
    enqueueTask(action, args);
  }
}

export function initDatabaseSync() {
  return initSyncQueueListener(executeRawAction);
}

export const dbService = {
  /**
   * Mengambil seluruh data pengguna yang terautentikasi dari Supabase.
   */
  async fetchFullUserData(userId: string) {
    if (!isSupabaseConfigured()) return null;
    const supabase = createClient();

    try {
      // 1. Profile
      const profilePromise = supabase.from("profiles").select("*").eq("id", userId).maybeSingle();

      // 2. Wallets
      const walletsPromise = supabase.from("wallets").select("*").eq("user_id", userId).order("created_at", { ascending: true });

      // 3. Categories (kategori bawaan user_id IS NULL + kategori buatan user)
      const categoriesPromise = supabase.from("categories").select("*").or(`user_id.is.null,user_id.eq.${userId}`);

      // 4. Transactions
      const transactionsPromise = supabase.from("transactions").select("*").eq("user_id", userId).order("date", { ascending: false });

      // 5. Budgets
      const budgetsPromise = supabase.from("budgets").select("*").eq("user_id", userId);

      // 6. Savings Goals & Entries
      const goalsPromise = supabase.from("savings_goals").select("*, savings_entries(*)").eq("user_id", userId);

      // 7. Recurrings
      const recurringsPromise = supabase.from("recurrings").select("*").eq("user_id", userId);

      // 8. Notifications
      const notifsPromise = supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false });

      const [
        { data: profData },
        { data: walletsData },
        { data: categoriesData },
        { data: txData },
        { data: budgetsData },
        { data: goalsData },
        { data: recurringsData },
        { data: notifsData },
      ] = await Promise.all([
        profilePromise,
        walletsPromise,
        categoriesPromise,
        transactionsPromise,
        budgetsPromise,
        goalsPromise,
        recurringsPromise,
        notifsPromise,
      ]);

      // Map profiles & settings
      let user: UserProfile | null = null;
      let settingsPatch: Partial<AppSettings> = {};

      if (profData) {
        user = {
          name: profData.name,
          email: "", // diisi dari auth user
          avatarColor: profData.avatar_color,
        };
        settingsPatch = {
          currency: (profData.currency as AppSettings["currency"]) || "IDR",
          dateFormat: (profData.date_format as AppSettings["dateFormat"]) || "dd MMM yyyy",
          showBalance: profData.show_balance ?? true,
          notifBudget: profData.notif_budget ?? true,
          notifRecurring: profData.notif_recurring ?? true,
          notifSavings: profData.notif_savings ?? true,
        };
      }

      // Map wallets
      const wallets: Wallet[] = (walletsData || []).map((w: any) => ({
        id: w.id,
        name: w.name,
        type: w.type,
        icon: w.icon,
        color: w.color,
        initialBalance: Number(w.initial_balance) || 0,
        createdAt: w.created_at,
      }));

      // Map categories
      const categories: Category[] = (categoriesData || []).map((c: any) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        icon: c.icon,
        color: c.color,
        isDefault: Boolean(c.is_default),
      }));

      // Map transactions
      const transactions: Transaction[] = (txData || []).map((t: any) => ({
        id: t.id,
        type: t.type,
        amount: Number(t.amount) || 0,
        description: t.description,
        categoryId: t.category_id || undefined,
        walletId: t.wallet_id,
        fromWalletId: t.from_wallet_id || undefined,
        toWalletId: t.to_wallet_id || undefined,
        goalId: t.goal_id || undefined,
        date: t.date,
        note: t.note || undefined,
        attachment: t.attachment_url || undefined,
        createdAt: t.created_at,
      }));

      // Map budgets
      const budgets: Budget[] = (budgetsData || []).map((b: any) => ({
        id: b.id,
        categoryId: b.category_id,
        amount: Number(b.amount) || 0,
        period: b.period || "monthly",
        createdAt: b.created_at,
      }));

      // Map savings goals & entries
      const savingsGoals: SavingsGoal[] = (goalsData || []).map((g: any) => {
        const entries: SavingsEntry[] = (g.savings_entries || []).map((e: any) => ({
          id: e.id,
          goalId: e.goal_id,
          type: e.type,
          amount: Number(e.amount) || 0,
          date: e.date,
          walletId: e.wallet_id || undefined,
          note: e.note || undefined,
        }));
        return {
          id: g.id,
          name: g.name,
          targetAmount: Number(g.target_amount) || 0,
          icon: g.icon,
          color: g.color,
          deadline: g.deadline,
          createdAt: g.created_at,
          entries,
        };
      });

      // Map recurrings
      const recurrings: Recurring[] = (recurringsData || []).map((r: any) => ({
        id: r.id,
        type: r.type,
        amount: Number(r.amount) || 0,
        description: r.description,
        categoryId: r.category_id,
        walletId: r.wallet_id,
        frequency: r.frequency,
        startDate: r.created_at,
        active: Boolean(r.active),
        lastProcessed: r.last_processed || undefined,
        createdAt: r.created_at,
      }));

      // Map notifications
      const notifications: AppNotification[] = (notifsData || []).map((n: any) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        date: n.created_at,
        read: Boolean(n.read),
      }));

      return {
        user,
        settingsPatch,
        wallets,
        categories,
        transactions,
        budgets,
        savingsGoals,
        recurrings,
        notifications,
      };
    } catch (err) {
      console.error("[Supabase dbService] Error fetching data:", err);
      return null;
    }
  },

  // ---- Wallets ----
  async saveWallet(wallet: Wallet, userId: string) {
    return runWithOfflineQueue("saveWallet", [wallet, userId]);
  },

  async deleteWallet(id: string) {
    return runWithOfflineQueue("deleteWallet", [id]);
  },

  // ---- Categories ----
  async saveCategory(cat: Category, userId: string) {
    return runWithOfflineQueue("saveCategory", [cat, userId]);
  },

  async deleteCategory(id: string) {
    return runWithOfflineQueue("deleteCategory", [id]);
  },

  // ---- Transactions ----
  async saveTransaction(tx: Transaction, userId: string) {
    return runWithOfflineQueue("saveTransaction", [tx, userId]);
  },

  async deleteTransaction(id: string) {
    return runWithOfflineQueue("deleteTransaction", [id]);
  },

  // ---- Budgets ----
  async saveBudget(b: Budget, userId: string) {
    return runWithOfflineQueue("saveBudget", [b, userId]);
  },

  async deleteBudget(id: string) {
    return runWithOfflineQueue("deleteBudget", [id]);
  },

  // ---- Savings Goals & Entries ----
  async saveGoal(goal: SavingsGoal, userId: string) {
    return runWithOfflineQueue("saveGoal", [goal, userId]);
  },

  async deleteGoal(id: string) {
    return runWithOfflineQueue("deleteGoal", [id]);
  },

  async saveSavingsEntry(entry: SavingsEntry) {
    return runWithOfflineQueue("saveSavingsEntry", [entry]);
  },

  // ---- Recurrings ----
  async saveRecurring(rec: Recurring, userId: string) {
    return runWithOfflineQueue("saveRecurring", [rec, userId]);
  },

  async deleteRecurring(id: string) {
    return runWithOfflineQueue("deleteRecurring", [id]);
  },

  // ---- Notifications ----
  async saveNotification(n: AppNotification, userId: string) {
    return runWithOfflineQueue("saveNotification", [n, userId]);
  },

  async markNotificationRead(id: string) {
    return runWithOfflineQueue("markNotificationRead", [id]);
  },

  async clearNotifications(userId: string) {
    return runWithOfflineQueue("clearNotifications", [userId]);
  },

  // ---- Profile & Settings ----
  async updateProfile(userId: string, patch: Partial<UserProfile>, settings?: Partial<AppSettings>) {
    return runWithOfflineQueue("updateProfile", [userId, patch, settings]);
  },

  // ---- Storage: Upload Bukti Transaksi ----
  async uploadReceipt(file: File, userId: string): Promise<{ url: string | null; error: string | null }> {
    if (!isSupabaseConfigured()) {
      return { url: null, error: "Supabase belum terhubung." };
    }
    const supabase = createClient();
    const fileExt = file.name.split(".").pop();
    const cleanFileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `${userId}/${cleanFileName}`;

    const { error: uploadErr } = await supabase.storage.from("receipts").upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

    if (uploadErr) {
      return { url: null, error: uploadErr.message };
    }

    // Buat signed URL (berlaku 1 tahun) agar file private dapat ditampilkan di frontend
    const { data: signData, error: signErr } = await supabase.storage
      .from("receipts")
      .createSignedUrl(filePath, 60 * 60 * 24 * 365);

    if (signErr || !signData) {
      // Fallback ke public URL jika bucket dijadikan publik
      const { data: pubData } = supabase.storage.from("receipts").getPublicUrl(filePath);
      return { url: pubData.publicUrl, error: null };
    }

    return { url: signData.signedUrl, error: null };
  },
};
