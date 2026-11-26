import type {
  Wallet,
  Category,
  Transaction,
  Budget,
  SavingsGoal,
  Recurring,
  AppNotification,
  UserProfile,
} from "./types";
import { startOfMonth, addMonths } from "date-fns";

// ============================================================
// Demo data DOMPETACU — realistis, saling terhubung, IDR
// Semua transaksi dibangkitkan deterministik (seed) agar stabil.
// ============================================================

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let idCounter = 0;
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

function at(date: Date, day: number, hour = 10, minute = 0): string {
  const d = new Date(date.getFullYear(), date.getMonth(), Math.min(Math.max(day, 1), 28), hour, minute);
  return d.toISOString();
}

export function makeDemoUser(): UserProfile {
  return { name: "Andi Pratama", email: "demo@dompetacu.id", avatarColor: "#2589D8" };
}

export interface DemoBundle {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  recurrings: Recurring[];
  notifications: AppNotification[];
}

export function buildDemoData(): DemoBundle {
  const rnd = mulberry32(20240915);
  const now = new Date();
  const pick = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
  const pickOne = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];

  const mkWallet = (name: string, type: Wallet["type"], icon: string, color: string, initialBalance: number, createdAt: string): Wallet => ({
    id: uid("w"), name, type, icon, color, initialBalance, createdAt,
  });

  const wallets: Wallet[] = [
    mkWallet("Tunai", "cash", "banknote", "#55B879", 1000000, at(addMonths(now, -6), 1)),
    mkWallet("Bank BCA", "bank", "landmark", "#2589D8", 12500000, at(addMonths(now, -6), 1)),
    mkWallet("GoPay", "ewallet", "smartphone", "#4EC3C0", 500000, at(addMonths(now, -6), 1)),
    mkWallet("OVO", "ewallet", "wallet", "#9B6EDC", 300000, at(addMonths(now, -6), 2)),
  ];
  const [tunai, bca, gopay, ovo] = wallets;

  const mkCat = (name: string, type: Category["type"], icon: string, color: string, isDefault = true): Category => ({
    id: uid("c"), name, type, icon, color, isDefault,
  });

  const categories: Category[] = [
    mkCat("Makanan & Minuman", "expense", "utensils", "#E9AC49"),
    mkCat("Transportasi", "expense", "car", "#2589D8"),
    mkCat("Belanja", "expense", "shopping-bag", "#9B6EDC"),
    mkCat("Tagihan & Utilitas", "expense", "receipt", "#E56C6C"),
    mkCat("Hiburan", "expense", "clapperboard", "#4EC3C0"),
    mkCat("Kesehatan", "expense", "heart-pulse", "#F2795C"),
    mkCat("Pendidikan", "expense", "graduation-cap", "#6C8AF0"),
    mkCat("Rumah & Kos", "expense", "home", "#7E8B99"),
    mkCat("Gaji", "income", "briefcase", "#55B879"),
    mkCat("Freelance", "income", "laptop", "#2589D8"),
    mkCat("Bonus", "income", "gift", "#E9AC49"),
    mkCat("Investasi", "income", "trending", "#4EC3C0"),
    mkCat("Lainnya", "income", "ellipsis", "#7E8B99"),
  ];
  const catByName = (name: string) => categories.find((c) => c.name === name)!;

  // ---- Target tabungan dibuat lebih dulu agar transaksi bisa tertaut ----
  const mkGoal = (name: string, target: number, icon: string, color: string, monthsAhead: number): SavingsGoal => ({
    id: uid("g"),
    name,
    targetAmount: target,
    icon,
    color,
    deadline: at(addMonths(now, monthsAhead), 1),
    createdAt: at(startOfMonth(addMonths(now, -2)), 1),
    entries: [],
    reachedNotified: false,
  });

  const savingsGoals: SavingsGoal[] = [
    mkGoal("Laptop Baru", 12000000, "laptop", "#2589D8", 5),
    mkGoal("Dana Darurat", 20000000, "piggy-bank", "#55B879", 10),
    mkGoal("Liburan ke Bali", 8000000, "plane", "#4EC3C0", 4),
    mkGoal("Smartphone", 6000000, "smartphone", "#9B6EDC", 3),
  ];
  const danaDarurat = savingsGoals[1];
  const laptopGoal = savingsGoals[0];

  const transactions: Transaction[] = [];
  const mkTx = (tx: Omit<Transaction, "id" | "createdAt">): Transaction => {
    const t: Transaction = { ...tx, id: uid("tx"), createdAt: tx.date };
    transactions.push(t);
    return t;
  };

  const addDeposit = (goal: SavingsGoal, amount: number, monthBack: number, note?: string) => {
    const date = at(addMonths(startOfMonth(now), -monthBack), 15, 11);
    goal.entries.push({
      id: uid("e"),
      goalId: goal.id,
      type: "deposit",
      amount,
      date,
      walletId: bca.id,
      note: note ?? "Setoran rutin",
    });
    mkTx({ type: "savings_deposit", amount, description: `Setoran ${goal.name}`, walletId: bca.id, date, note, goalId: goal.id });
  };

  // Setoran historis (3 bulan terakhir)
  addDeposit(laptopGoal, 1000000, 3);
  addDeposit(laptopGoal, 1000000, 2);
  addDeposit(laptopGoal, 1000000, 1);
  addDeposit(danaDarurat, 500000, 3);
  addDeposit(danaDarurat, 500000, 2);
  addDeposit(danaDarurat, 500000, 1, "Menabung rutin");

  // ---- 6 bulan terakhir ----
  for (let m = 5; m >= 0; m--) {
    const monthRef = addMonths(now, -m);
    const isCurrentMonth = m === 0;
    const today = now.getDate();

    // Gaji tiap bulan (25)
    if (!isCurrentMonth || today >= 25) {
      mkTx({ type: "income", amount: 8500000, description: "Gaji bulanan", categoryId: catByName("Gaji").id, walletId: bca.id, date: at(monthRef, 25, 9), note: "Transfer PT Maju Bersama" });
    }
    // Sewa kos (1)
    if (!isCurrentMonth || today >= 1) {
      mkTx({ type: "expense", amount: 1500000, description: "Sewa kos", categoryId: catByName("Rumah & Kos").id, walletId: bca.id, date: at(monthRef, 1, 8) });
    }
    // Listrik (5)
    if (!isCurrentMonth || today >= 5) {
      mkTx({ type: "expense", amount: pick(280, 360) * 1000, description: "Tagihan listrik", categoryId: catByName("Tagihan & Utilitas").id, walletId: bca.id, date: at(monthRef, 5, 9) });
    }
    // Internet (8)
    if (!isCurrentMonth || today >= 8) {
      mkTx({ type: "expense", amount: 300000, description: "Internet & WiFi", categoryId: catByName("Tagihan & Utilitas").id, walletId: bca.id, date: at(monthRef, 8, 9) });
    }
    // Streaming (12)
    if (!isCurrentMonth || today >= 12) {
      mkTx({ type: "expense", amount: 54000, description: "Langganan streaming", categoryId: catByName("Hiburan").id, walletId: gopay.id, date: at(monthRef, 12, 10) });
    }
    // Topup & tarik tunai — menjaga saldo tiap dompet tetap sehat
    if (!isCurrentMonth || today >= 3) {
      mkTx({ type: "transfer", amount: 900000, description: "Tarik tunai", walletId: bca.id, fromWalletId: bca.id, toWalletId: tunai.id, date: at(monthRef, 3, 8) });
    }
    if (!isCurrentMonth || today >= 6) {
      mkTx({ type: "transfer", amount: 500000, description: "Top up GoPay", walletId: bca.id, fromWalletId: bca.id, toWalletId: gopay.id, date: at(monthRef, 6, 12) });
    }
    if (!isCurrentMonth || today >= 12) {
      mkTx({ type: "transfer", amount: 600000, description: "Top up OVO", walletId: bca.id, fromWalletId: bca.id, toWalletId: ovo.id, date: at(monthRef, 12, 12, 30) });
    }
    if (!isCurrentMonth || today >= 20) {
      mkTx({ type: "transfer", amount: 500000, description: "Top up GoPay", walletId: bca.id, fromWalletId: bca.id, toWalletId: gopay.id, date: at(monthRef, 20, 15) });
    }
    // Proyek freelance rutin (tanggal 15) — pemasukan menengah bulan berjalan
    if (!isCurrentMonth || today >= 15) {
      mkTx({ type: "income", amount: pick(12, 24) * 100000, description: "Pembayaran proyek freelance", categoryId: catByName("Freelance").id, walletId: bca.id, date: at(monthRef, 15, 14) });
    }
    // Freelance kadang-kadang
    if (rnd() > 0.45 && (!isCurrentMonth || today >= 18)) {
      mkTx({ type: "income", amount: pick(8, 26) * 100000, description: "Proyek desain freelance", categoryId: catByName("Freelance").id, walletId: bca.id, date: at(monthRef, pick(14, 24), 14) });
    }
    // Bonus di bulan ke-2 & ke-5 lalu
    if (m === 2 || m === 5) {
      mkTx({ type: "income", amount: m === 5 ? 2000000 : 1500000, description: "Bonus kinerja", categoryId: catByName("Bonus").id, walletId: bca.id, date: at(monthRef, 27, 9) });
    }

    // Harian: makan & transport
    const dailyUntil = isCurrentMonth ? today : 28;
    for (let day = 1; day <= dailyUntil; day++) {
      const date = at(monthRef, day, pick(7, 20), pick(0, 59));

      // Makan 1-2x per hari
      const meals = rnd() > 0.55 ? 2 : 1;
      for (let i = 0; i < meals; i++) {
        const r = rnd();
        const wallet = r < 0.2 ? tunai : r < 0.55 ? gopay : r < 0.85 ? ovo : bca;
        const amount = rnd() > 0.75 ? pick(35, 75) * 1000 : pick(12, 35) * 1000;
        const desc = pickOne(["Makan siang", "Kopi & snack", "Makan malam", "Sarapan", "Nasi padang", "Pesan online"]);
        mkTx({ type: "expense", amount, description: desc, categoryId: catByName("Makanan & Minuman").id, walletId: wallet.id, date });
      }

      // Transport ~80% hari
      if (rnd() > 0.2) {
        const r = rnd();
        const wallet = r < 0.4 ? gopay : r < 0.65 ? tunai : r < 0.85 ? ovo : bca;
        const amount = rnd() > 0.7 ? pick(25, 45) * 1000 : pick(10, 24) * 1000;
        const desc = pickOne(["Ojek online", "Naik KRL", "Bensin motor", "Parkir & tol", "Angkot"]);
        mkTx({ type: "expense", amount, description: desc, categoryId: catByName("Transportasi").id, walletId: wallet.id, date });
      }

      // Belanja mingguan / dadakan (dibayar via bank)
      if (rnd() > 0.9) {
        mkTx({ type: "expense", amount: pick(80, 600) * 1000, description: pickOne(["Belanja bulanan", "Belanja bahan makanan", "Beli pakaian", "Belanja online"]), categoryId: catByName("Belanja").id, walletId: bca.id, date });
      }
      // Hiburan akhir pekan
      if (day % 7 === 6 && rnd() > 0.4) {
        mkTx({ type: "expense", amount: pick(50, 250) * 1000, description: pickOne(["Nonton bioskop", "Main futsal", "Game & hiburan", "Nongkrong"]), categoryId: catByName("Hiburan").id, walletId: rnd() > 0.5 ? tunai.id : gopay.id, date });
      }
      // Kesehatan jarang
      if (rnd() > 0.96) {
        mkTx({ type: "expense", amount: pick(60, 400) * 1000, description: pickOne(["Vitamin & suplemen", "Obat apotek", "Konsultasi dokter"]), categoryId: catByName("Kesehatan").id, walletId: tunai.id, date });
      }
    }
  }

  // ---- Anggaran bulan berjalan ----
  const budgets: Budget[] = [
    { id: uid("b"), categoryId: catByName("Makanan & Minuman").id, amount: 2000000, period: "monthly", createdAt: at(startOfMonth(now), 1) },
    { id: uid("b"), categoryId: catByName("Transportasi").id, amount: 800000, period: "monthly", createdAt: at(startOfMonth(now), 1) },
    { id: uid("b"), categoryId: catByName("Belanja").id, amount: 1200000, period: "monthly", createdAt: at(startOfMonth(now), 1) },
    { id: uid("b"), categoryId: catByName("Hiburan").id, amount: 500000, period: "monthly", createdAt: at(startOfMonth(now), 1) },
    { id: uid("b"), categoryId: catByName("Tagihan & Utilitas").id, amount: 700000, period: "monthly", createdAt: at(startOfMonth(now), 1) },
  ];

  // ---- Transaksi berulang ----
  const recurrings: Recurring[] = [
    { id: uid("r"), type: "income", amount: 8500000, description: "Gaji bulanan", categoryId: catByName("Gaji").id, walletId: bca.id, frequency: "monthly", startDate: at(addMonths(now, -6), 25), active: true, lastProcessed: at(addMonths(now, -1), 25), createdAt: at(addMonths(now, -6), 25) },
    { id: uid("r"), type: "expense", amount: 1500000, description: "Sewa kos", categoryId: catByName("Rumah & Kos").id, walletId: bca.id, frequency: "monthly", startDate: at(addMonths(now, -6), 1), active: true, lastProcessed: at(addMonths(now, -1), 1), createdAt: at(addMonths(now, -6), 1) },
    { id: uid("r"), type: "expense", amount: 300000, description: "Internet & WiFi", categoryId: catByName("Tagihan & Utilitas").id, walletId: bca.id, frequency: "monthly", startDate: at(addMonths(now, -6), 8), active: true, lastProcessed: at(addMonths(now, -1), 8), createdAt: at(addMonths(now, -6), 8) },
    { id: uid("r"), type: "expense", amount: 54000, description: "Langganan streaming", categoryId: catByName("Hiburan").id, walletId: gopay.id, frequency: "monthly", startDate: at(addMonths(now, -6), 12), active: true, lastProcessed: at(addMonths(now, -1), 12), createdAt: at(addMonths(now, -6), 12) },
    { id: uid("r"), type: "expense", amount: 250000, description: "Iuran keamanan & kebersihan", categoryId: catByName("Rumah & Kos").id, walletId: tunai.id, frequency: "monthly", startDate: at(addMonths(now, -3), 5), active: false, createdAt: at(addMonths(now, -3), 5) },
  ];

  // ---- Notifikasi awal ----
  const notifications: AppNotification[] = [
    { id: uid("n"), type: "account", title: "Selamat datang di DOMPETACU", message: "Akun demo berhasil dimuat. Coba tambahkan transaksi pertama Anda.", date: at(now, Math.max(now.getDate() - 1, 1), 9), read: false },
    { id: uid("n"), type: "budget", title: "Anggaran Makanan & Minuman", message: "Penggunaan anggaran bulan ini telah mencapai 80%.", date: at(now, Math.max(now.getDate() - 2, 1), 12), read: false },
    { id: uid("n"), type: "savings", title: "Dana Darurat bertambah", message: "Setoran Rp500.000 berhasil disimpan. Terus semangat menabung!", date: at(now, Math.max(now.getDate() - 3, 1), 11), read: true },
    { id: uid("n"), type: "recurring", title: "Pengingat transaksi berulang", message: "Tagihan Internet & WiFi jatuh tempo pada tanggal 8 setiap bulannya.", date: at(now, Math.max(now.getDate() - 5, 1), 8), read: true },
  ];

  return { wallets, categories, transactions, budgets, savingsGoals, recurrings, notifications };
}
