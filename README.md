# DOMPETACU — Manage Your Finance

> **Aplikasi Web Pengelola Keuangan Pribadi Modern Berbasis Next.js, Tailwind CSS, Framer Motion, dan Supabase**  
> Dokumentasi lengkap & referensi penyusunan presentasi (PPT) Mata Kuliah **Interaksi Manusia dan Komputer (IMK)**.

---

## Daftar Isi

1. [Gambaran Umum & Latar Belakang](#1-gambaran-umum--latar-belakang)
2. [Analisis Aspek IMK (Human-Computer Interaction)](#2-analisis-aspek-imk-human-computer-interaction)
   - [2.1 Penerapan 8 Aturan Emas Shneiderman](#21-penerapan-8-aturan-emas-shneiderman-eight-golden-rules)
   - [2.2 Penerapan 10 Heuristik Usability Jakob Nielsen](#22-penerapan-10-heuristik-usability-jakob-nielsen)
   - [2.3 Ergonomi Visual, Warna, Tipografi, & Desain Gerak (Motion UX)](#23-ergonomi-visual-warna-tipografi--desain-gerak-motion-ux)
   - [2.4 Desain Responsif Multi-Perangkat (Desktop & Mobile)](#24-desain-responsif-multi-perangkat-desktop--mobile)
3. [Arsitektur Informasi & Daftar Lengkap Fitur (13 Halaman)](#3-arsitektur-informasi--daftar-lengkap-fitur-13-halaman)
4. [Arsitektur Teknis & Tech Stack](#4-arsitektur-teknis--tech-stack)
5. [Basis Data, Keamanan (RLS), & Offline Resilience](#5-basis-data-keamanan-rls--offline-resilience)
6. [Struktur Direktori Project](#6-struktur-direktori-project)
7. [Cara Menjalankan Project Secara Lokal](#7-cara-menjalankan-project-secara-lokal)
8. [Rekomendasi Outline Slide PPT Presentasi IMK](#8-rekomendasi-outline-slide-ppt-presentasi-imk)

---

## 1. Gambaran Umum & Latar Belakang

### Masalah yang Diangkat
Banyak pengguna—terutama mahasiswa dan pekerja muda—mengalami kesulitan melacak arus kas harian karena pencatatan masih dilakukan secara manual, terpisah di beberapa dompet (tunai, rekening bank, *e-wallet*), serta minimnya umpan balik visual ketika pengeluaran mulai mendekati batas anggaran. Aplikasi pencatat keuangan yang terlalu kompleks justru meningkatkan *cognitive load* (beban kognitif) sehingga pengguna cepat berhenti menggunakannya.

### Solusi: DOMPETACU
**DOMPETACU** (*Manage Your Finance*) dirancang sebagai aplikasi manajemen keuangan pribadi berbasis web dengan pendekatan **Human-Centered Design (HCD)**:
- **Cepat & Minim Hambatan**: Pencatatan pemasukan, pengeluaran, maupun transfer antardompet dapat diakses langsung dari halaman utama (*Dashboard*) atau tombol aksi cepat di tengah navigasi bawah (*mobile*).
- **Jelas Secara Visual**: Memadukan ringkasan saldo real-time, grafik interaktif, kalender arus kas harian, pengingat anggaran otomatis, serta *insight* rasio tabungan.
- **Adaptif & Aman**: Mendukung sinkronisasi multi-user berbasis cloud (**Supabase** dengan *Row Level Security*), autentikasi Email/Password maupun **Google OAuth**, serta tetap tangguh saat koneksi internet tidak stabil melalui mekanisme *offline sync queue*.

---

## 2. Analisis Aspek IMK (Human-Computer Interaction)

Bagian ini dirancang khusus sebagai landasan teori dan pembuktian implementasi pada presentasi mata kuliah **Interaksi Manusia dan Komputer (IMK)**.

### 2.1 Penerapan 8 Aturan Emas Shneiderman (*Eight Golden Rules*)

| No | Prinsip Shneiderman | Implementasi Nyata pada DOMPETACU |
| :---: | :--- | :--- |
| **1** | **Strive for Consistency** *(Konsistensi)* | Seluruh antarmuka memakai sistem desain seragam: kartu `.card-soft` (`rounded-[20px]`/`[24px]`), tipografi **Plus Jakarta Sans**, ikon **Lucide React**, komponen **shadcn/ui** berbasis Radix UI, serta pemetaan warna konsisten (`#55B879` untuk pemasukan/aman, `#E56C6C` untuk pengeluaran/bahaya, `#E9AC49` untuk peringatan, `#2589D8` untuk aksi utama). |
| **2** | **Enable Frequent Users to Use Shortcuts** *(Pintasan)* | Pengguna mahir/rutin dapat langsung menekan **Quick Actions** (*Pemasukan, Pengeluaran, Transfer*) di Balance Card, 4 kartu **Shortcut Menu** (*Riwayat, Statistik, Anggaran, Dompet*), serta tombol tengah **`+`** (*Floating Action Button*) pada `BottomNav` versi mobile. |
| **3** | **Offer Informative Feedback** *(Umpan Balik Informatif)* | Setiap aksi memberi umpan balik instan: notifikasi *toast* (`sonner`), spinner `Loader2` pada tombol proses asinkron (login, daftar, upload struk, export PDF), progress bar warna dinamis pada anggaran & tabungan, `TopSyncIndicator` saat sinkronisasi latar belakang, dan indikator menu aktif beranimasi (`layoutId`). |
| **4** | **Design Dialogs to Yield Closure** *(Penutupan Aksi yang Jelas)* | Alur transaksi, transfer, target tabungan, dan reset password dikemas dalam dialog/kartu terstruktur dengan status awal, proses validasi, penutupan modal otomatis saat sukses, serta pesan konfirmasi jelas (misalnya halaman konfirmasi `ForgotSuccess`). |
| **5** | **Offer Simple Error Handling** *(Pencegahan & Penanganan Error)* | Validasi form dilakukan sebelum pengiriman data dengan pesan kesalahan spesifik di bawah setiap input (format email, panjang password, nominal `> 0`, pemilihan kategori/dompet, serta batas ukuran & tipe file struk maks 5MB JPG/PNG/WEBP/PDF). |
| **6** | **Permit Easy Reversal of Actions** *(Kemudahan Pembatalan)* | Setiap transaksi yang sudah dicatat dapat dibuka kembali melalui `TransactionDetailModal` untuk **diubah (edit)** atau **dihapus**, dan saldo dompet akan otomatis dihitung ulang (*recalculated*) secara akurat. |
| **7** | **Support Internal Locus of Control** *(Kendali Penuh Pengguna)* | Pengguna dapat menyembunyikan/menampilkan nominal saldo secara instan (**Eye/EyeOff toggle** pada Balance Card), memilih tema (**Terang, Gelap, Sistem**), mengubah format tanggal, mengatur preferensi notifikasi, serta mengekspor/mengimpor data CSV & PDF kapan saja. |
| **8** | **Reduce Short-Term Memory Load** *(Mengurangi Beban Ingatan)* | Data transaksi dikelompokkan otomatis per tanggal, kategori diwakili ikon & warna pembeda (`CategoryIcon`), riwayat memiliki pencarian & filter multi-dimensi, dan sistem memproses *Transaksi Berulang* serta peringatan anggaran `>= 80%` secara otomatis. |

---

### 2.2 Penerapan 10 Heuristik Usability Jakob Nielsen

1. **Visibility of System Status**:
   - *Initial load & OAuth verification*: `BrandSplash` menampilkan status jujur (*"Menyiapkan sistem keuangan..."* / *"Memeriksa sesi akun..."*) dengan *progress bar* tak tentu (*indeterminate*)—tanpa persentase palsu.
   - *Background sync*: `TopSyncIndicator` menampilkan garis tipis animasi di tepi atas layar tanpa memblokir interaksi pengguna.
   - *Initial data fetch*: `DashboardSkeleton` dan `PageContentSkeleton` meniru tata letak halaman asli agar tidak terjadi layar kosong atau pergeseran tata letak (*layout shift*).
2. **Match Between System and the Real World**:
   - Menggunakan istilah keuangan sehari-hari dalam Bahasa Indonesia: *Dompet (Tunai, Bank, E-Wallet), Pemasukan, Pengeluaran, Transfer, Anggaran, Target Tabungan, Struk*, dan mata uang Rupiah (`IDR`).
3. **User Control and Freedom**:
   - Setiap modal transaksi/anggaran/dompet memiliki tombol **Batal**, tombol tutup, serta dialog konfirmasi `ConfirmDialog` sebelum aksi berisiko seperti menghapus akun data atau keluar (*logout*).
4. **Consistency and Standards**:
   - Mengikuti konvensi navigasi web modern: *Sidebar* di sisi kiri untuk desktop (`lg:pl-[264px]`), *TopNavbar* lengket (*sticky*) dengan notifikasi & profil di kanan atas, serta *Bottom Navigation* 5 item di perangkat mobile.
5. **Error Prevention**:
   - Kategori bawaan yang masih dipakai atau `isDefault` dicegah agar tidak terhapus sembarangan (`deleteCategory` memeriksa ketergantungan dengan transaksi dan transaksi berulang); tombol submit dinonaktifkan (`disabled={loading}`) saat proses berlangsung untuk mencegah *double submit*.
6. **Recognition Rather Than Recall**:
   - Dropdown pemilihan kategori dan dompet menampilkan nama beserta ikon/warna, bukan sekadar teks polos.
7. **Flexibility and Efficiency of Use**:
   - Pencarian cepat di Riwayat dan Transaksi mencocokkan deskripsi, nama kategori, dan nama dompet sekaligus; mendukung impor/ekspor CSV dan laporan PDF siap cetak.
8. **Aesthetic and Minimalist Design**:
   - Antarmuka bersih (*whitespace* lega, kartu bertepi halus `#E9EAED`, tanpa elemen dekoratif berlebihan).
9. **Help Users Recognize, Diagnose, and Recover from Errors**:
   - Pesan error autentikasi Supabase diterjemahkan menjadi instruksi yang ramah pengguna (contoh: *"Email atau password salah."*, *"Email belum dikonfirmasi. Periksa kotak masuk/spam email Anda."*).
10. **Help and Documentation / Accessibility**:
    - Menggunakan atribut aksesibilitas (`aria-label`, `aria-current="page"`, `aria-busy`, `role="alert"`, `role="status"`), label form eksplisit (`htmlFor`), serta kepatuhan penuh terhadap preferensi sistem **`prefers-reduced-motion`**.

---

### 2.3 Ergonomi Visual, Warna, Tipografi, & Desain Gerak (*Motion UX*)

#### Sistem Warna Semantik (`src/app/globals.css`)
Pemilihan warna dirancang untuk kontras tinggi dan identifikasi status finansial secara cepat (*pre-attentive processing*):

| Token Warna | Light Mode | Dark Mode | Fungsi Semantik (IMK) |
| :--- | :---: | :---: | :--- |
| **Background** | `#F1F2F4` | `#131519` | Latar kanvas netral agar kartu konten lebih menonjol |
| **Card / Surface** | `#FFFFFF` | `#1B1E23` | Hierarki permukaan yang memisahkan kelompok informasi |
| **Primary (Biru)** | `#2589D8` | `#3D9AE0` | Identitas brand, CTA utama, indikator fokus & aktif |
| **Success (Hijau)** | `#55B879` | `#55B879` | Pemasukan, progres sehat, target tabungan tercapai |
| **Warning (Kuning)** | `#E9AC49` | `#E9AC49` | Peringatan anggaran mencapai `>= 80%` |
| **Danger (Merah)** | `#E56C6C` | `#E56C6C` | Pengeluaran, anggaran terlampaui (`> 100%`), aksi hapus |

#### Tipografi
- Menggunakan **Plus Jakarta Sans** (`400`, `500`, `600`, `700`, `800`) yang memiliki keterbacaan sangat baik pada angka nominal Rupiah (`text-[34px]`–`text-[40px]` pada Total Saldo) dan label mikro (`10px`–`13px`).

#### Desain Gerak (*Motion UX*) (`src/components/app/common/MotionPrimitives.tsx`)
Animasi diterapkan dengan prinsip **fungsional, cepat, dan tidak mengganggu**:
- Menggunakan **Framer Motion** (`^12.23.2`) dengan kurva *easing* natural `[0.22, 1, 0.36, 1]` dan animasi berbasis properti GPU (`opacity`, `transform`).
- **Preloader & Splash Screen (`BrandSplash`)**: Menampilkan logo resmi DOMPETACU dengan efek *ambient glow* dan *logoBreathe* yang tenang. Hanya muncul saat hydration awal atau ketika sesi auth awal sedang diperiksa—tidak menahan pengguna yang sudah memiliki cache sesi.
- **Transisi Halaman (`PageTransition`)**: Durasi singkat `200ms` tanpa *exit delay* agar perpindahan antar-13 menu terasa instan.
- **Staggered Entrance (`StaggerContainer` & `StaggerItem`)**: Mengatur ritme kemunculan kartu di Dashboard (`staggerChildren: 45ms`) untuk memandu mata pengguna dari Total Saldo ➔ Transaksi Terakhir ➔ Pintasan & Dompet ➔ Anggaran.
- **Aksesibilitas Motion (`prefers-reduced-motion`)**: Dibungkus `<MotionConfig reducedMotion="user">` serta `@media (prefers-reduced-motion: reduce)` di CSS agar seluruh animasi gerak otomatis dimatikan/disederhanakan bagi pengguna yang sensitif terhadap gerakan.

---

### 2.4 Desain Responsif Multi-Perangkat (*Desktop & Mobile*)

| Elemen Layout | Tampilan Desktop (`>= 1024px / lg`) | Tampilan Mobile & Tablet (`< 1024px`) |
| :--- | :--- | :--- |
| **Navigasi Utama** | `Sidebar` tetap di kiri (`w-[264px]`) dengan 4 grup menu dan `layoutId` pill aktif. | `BottomNav` 5 slot di bawah (Home, Riwayat, tombol `+`, Statistik, Profil) + laci menu hamburger (`Sheet`) di kiri atas. |
| **Header / TopNavbar** | Sapaan personal (*Selamat Pagi/Siang/Sore/Malam, Nama*) + tanggal lengkap + judul halaman. | Logo `logo_utama.svg` responsif + tombol notifikasi & avatar dropdown. |
| **Grid Dashboard** | Tata letak 3 kolom (2 kolom kiri untuk Balance Card & Riwayat, 1 kolom kanan untuk Shortcut, Dompet, Anggaran). | Tata letak 1 kolom vertikal dengan *greeting* khusus mobile di bagian paling atas. |

---

## 3. Arsitektur Informasi & Daftar Lengkap Fitur (13 Halaman)

Navigasi aplikasi diatur dalam **4 kategori informasi** agar pengguna mudah menemukan fitur (*Information Architecture*):

### Alur Autentikasi (`AuthFlow`)
- **Login & Daftar Akun**: Validasi input real-time, toggle lihat password, dan dukungan login/daftar cepat via **Google OAuth (PKCE)** melalui `/auth/callback`.
- **Lupa & Reset Password**: Alur pemulihan kata sandi melalui email terintegrasi dengan Supabase Auth.

### Menu Utama
1. **Dashboard (`DashboardPage`)**: Pusat kendali keuangan berisi Total Saldo (dengan tombol sembunyikan saldo), Quick Actions (Pemasukan, Pengeluaran, Transfer), ringkasan Inflow/Outflow bulan ini vs bulan lalu, 5 Transaksi Terakhir, Pintasan cepat, ringkasan Dompet, dan Top 3 Anggaran.
2. **Transaksi (`TransactionsPage`)**: Pencatatan transaksi lengkap beserta filter tab (*Semua, Pemasukan, Pengeluaran, Transfer, Tabungan*), pencarian cepat, lampiran foto/PDF struk, dan paginasi "Muat lebih banyak".
3. **Riwayat (`HistoryPage`)**: Penelusuran riwayat dengan filter multi-kriteria (tipe, kategori, dompet, periode bulan ini/3 bulan/tahun ini/semua, dan pengurutan terbaru/terlama/nominal tertinggi/terendah) yang dikelompokkan per tanggal.
4. **Statistik (`StatisticsPage`)**: Visualisasi data menggunakan **Recharts** berupa *Bar Chart* perbandingan Pemasukan vs Pengeluaran (Mingguan, Bulanan, 3 Bulan, Tahunan, Custom Date Range) serta *Donut Chart* proporsi pengeluaran per kategori.

### Menu Kelola
5. **Dompet (`WalletsPage`)**: Manajemen dompet multi-akun (Tunai, Bank, E-Wallet, Lainnya), perhitungan saldo otomatis, arus kas bulanan per dompet, riwayat transaksi per dompet, dan transfer antar-dompet.
6. **Anggaran (`BudgetPage`)**: Penetapan batas pengeluaran bulanan per kategori, banner peringatan otomatis bila ada anggaran mendekati (`>= 80%`) atau melampaui batas (`> 100%`), dan indikator warna progres.
7. **Target Tabungan (`SavingsPage`)**: Pengelolaan target finansial lengkap dengan tenggat waktu (*deadline*), progress bar, riwayat setoran (*deposit*), serta penarikan (*withdraw*) dana tabungan.
8. **Kategori (`CategoriesPage`)**: Pengelolaan 13 kategori master bawaan serta pembuatan/pengubahan kategori kustom (pemasukan/pengeluaran) dengan pilihan ikon dan warna.

### Menu Analisis
9. **Kalender (`CalendarPage`)**: Grid kalender bulanan interaktif yang menampilkan ringkasan pemasukan & pengeluaran pada setiap tanggal serta panel detail transaksi saat tanggal dipilih.
10. **Transaksi Berulang (`RecurringPage`)**: Penjadwalan otomatis pemasukan/pengeluaran rutin (harian, mingguan, bulanan, tahunan), toggle aktif/nonaktif, dan pemrosesan otomatis saat jatuh tempo.
11. **Insight Keuangan (`InsightsPage`)**: Analisis otomatis kondisi kesehatan finansial (*Savings Rate* / rasio menabung), perubahan kategori pengeluaran dibanding bulan lalu, dan ringkasan status anggaran/tabungan.

### Menu Lainnya
12. **Notifikasi (`NotificationsPage` & `NotificationDropdown`)**: Pusat pemberitahuan untuk peringatan anggaran, target tabungan tercapai, transaksi berulang, dan aktivitas akun dengan lencana jumlah belum dibaca.
13. **Pengaturan (`SettingsPage`)**: Pengaturan profil & warna avatar, keamanan (ubah password & keluar), pilihan tema (**Terang, Gelap, Sistem**), format tanggal, preferensi notifikasi, serta kelola data (**Export CSV**, **Export PDF**, **Import CSV**, dan hapus data).

---

## 4. Arsitektur Teknis & Tech Stack

| Layer | Teknologi & Library |
| :--- | :--- |
| **Framework & Bahasa** | Next.js `16.4.6` (App Router), React `19.0.0`, TypeScript `^5` |
| **Styling & Komponen UI** | Tailwind CSS `^4`, `tw-animate-css`, shadcn/ui, Radix UI Primitives, Lucide React `^0.525.0` |
| **Animasi & Transisi** | Framer Motion `^12.23.2`, CSS Keyframes + `prefers-reduced-motion` |
| **State Management** | Zustand `^5.0.6` (`useFinanceStore`, `useAuthStore`, `useUiStore`) dengan persistensi `localStorage` |
| **Visualisasi Data** | Recharts `^2.15.4` (Bar Chart & Pie/Donut Chart responsif) |
| **Utilitas & Ekspor** | `date-fns` `^4.1.0` (lokalisasi `id`), `jspdf` `^4.2.1` (Export PDF), `sonner` `^2.0.6` (Toast), `next-themes` `^0.4.6` |
| **Backend & Cloud** | Supabase (`@supabase/supabase-js` `^2.119.2`, `@supabase/ssr` `^0.12.7`): Auth (Email + Google OAuth PKCE), PostgreSQL + Row Level Security, Storage Bucket (`receipts`) |

---

## 5. Basis Data, Keamanan (RLS), & Offline Resilience

### Skema Database Supabase (9 Tabel PostgreSQL)
Seluruh data pengguna diisolasi menggunakan **Row Level Security (RLS)** sehingga setiap pengguna hanya dapat mengakses dan memodifikasi datanya sendiri:
1. `profiles` — Profil pengguna, warna avatar, dan preferensi tampilan/notifikasi.
2. `wallets` — Daftar dompet beserta tipe dan saldo awal.
3. `categories` — Kategori pemasukan & pengeluaran (master bawaan & kustom).
4. `transactions` — Seluruh catatan transaksi (`income`, `expense`, `transfer`, `savings_deposit`, `savings_withdraw`) beserta lampiran struk.
5. `budgets` — Batas anggaran bulanan per kategori.
6. `savings_goals` — Target tabungan beserta nominal target & tenggat waktu.
7. `savings_entries` — Catatan setoran & penarikan tiap target tabungan.
8. `recurrings` — Jadwal transaksi berulang.
9. `notifications` — Riwayat notifikasi pengguna.

### Penyimpanan Lampiran Struk (*Supabase Storage*)
- Bucket privat **`receipts`** dengan 4 *RLS policies*, batas ukuran maksimal **5 MB**, dan tipe file terizinkan: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.

### Mekanisme Offline Sync Queue (`src/lib/supabase/sync-queue.ts`)
- Perubahan data diterapkan secara optimistik ke UI dan disimpan di `localStorage` agar pengalaman pengguna terasa instan.
- Jika pengguna sedang *offline* atau koneksi ke Supabase gagal saat melakukan mutasi (`saveTransaction`, `saveWallet`, dll.), tugas tersebut otomatis masuk ke antrean `dompetacu_pending_sync_queue` dan akan **disinkronkan ulang secara otomatis** ketika event `online` browser aktif kembali.

---

## 6. Struktur Direktori Project

```text
dompetacu-project/
├── public/
│   ├── logo.svg                        # Favicon & ikon brand DOMPETACU
│   └── logo_utama.svg                  # Logo utama lengkap (ikon + wordmark) untuk Login & Navbar
├── src/
│   ├── app/
│   │   ├── api/route.ts                # Health-check API endpoint
│   │   ├── auth/callback/route.ts      # Handler PKCE OAuth callback (Google Login)
│   │   ├── globals.css                 # Design tokens warna, tema light/dark, CSS animations & reduced-motion
│   │   ├── layout.tsx                  # Root layout, Plus Jakarta Sans font, metadata & favicon
│   │   └── page.tsx                    # Entry point halaman utama (<AppRoot />)
│   ├── components/
│   │   ├── app/
│   │   │   ├── AppRoot.tsx             # Gerbang hydration, BrandSplash, auth session listener & MotionProvider
│   │   │   ├── auth/                   # AuthFlow, LoginForm, RegisterForm, PasswordForms
│   │   │   ├── common/                 # MotionPrimitives (Splash/Skeleton/Transition), PageHeader, EmptyState, DatePicker, AmountInput, ConfirmDialog
│   │   │   ├── notifications/          # NotificationDropdown & AvatarDropdown
│   │   │   ├── pages/                  # 13 halaman utama (Dashboard, Transactions, History, Statistics, Wallets, Budget, Savings, Calendar, Recurring, Insights, Categories, Notifications, Settings)
│   │   │   ├── shell/                  # AppShell, Sidebar, TopNavbar, BottomNav, nav-config
│   │   │   └── transactions/           # TransactionItem, TransactionModal, TransferModal, TransactionDetailModal
│   │   └── ui/                         # Komponen primitif shadcn/ui (Button, Dialog, Sheet, Skeleton, Switch, dll.)
│   └── lib/
│       ├── supabase/                   # Browser client, Server SSR client, Service layer, Sync Queue, & DB types
│       ├── exporters.ts                # Export CSV, Import CSV, & Export PDF (jsPDF)
│       ├── finance.ts                  # Kalkulasi saldo, arus kas, progres anggaran & tabungan
│       ├── format.ts                   # Pemformatan Rupiah (IDR), tanggal Indonesia, sapaan waktu
│       ├── icons.tsx                   # Pemetaan ikon & warna kategori/dompet
│       ├── store.ts                    # Store Zustand (Finance, Auth, UI)
│       └── types.ts                    # Definisi interface TypeScript
├── next.config.ts
└── package.json
```

---

## 7. Cara Menjalankan Project Secara Lokal

### Prasyarat
- **Node.js** versi 18+ (disarankan LTS)
- **npm** (atau **bun**)
- Akun & Project **Supabase** (opsional untuk sinkronisasi cloud; aplikasi tetap memiliki fallback state lokal)

### Langkah Instalasi

1. **Clone repositori & masuk ke folder project:**
   ```bash
   git clone https://github.com/iky-aja/dompetin.git
   cd dompetacu-project
   ```

2. **Install seluruh dependencies:**
   ```bash
   npm install
   ```

3. **Konfigurasi Environment Variables:**
   Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase Anda:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   ```

4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka browser dan akses `http://localhost:3000`.

5. **Perintah Verifikasi & Production Build:**
   ```bash
   npm run lint          # Pemeriksaan ESLint
   npx tsc --noEmit      # Pemeriksaan tipe TypeScript
   npm run build         # Build produksi Next.js
   ```

---

## 8. Rekomendasi Outline Slide PPT Presentasi IMK

Struktur berikut dapat langsung Anda jadikan kerangka pembuatan PowerPoint (10–12 slide):

| Slide | Judul Slide | Poin Utama yang Ditampilkan | Saran Visual di Slide |
| :---: | :--- | :--- | :--- |
| **1** | **Sampul (Cover)** | Judul: *DOMPETACU — Manage Your Finance*; Subjudul: *Perancangan Antarmuka Pengelola Keuangan Pribadi Berbasis Prinsip IMK*; Nama, NIM, Mata Kuliah IMK. | Logo utama (`logo_utama.svg`) & mockup tampilan Dashboard desktop + mobile. |
| **2** | **Latar Belakang & Identifikasi Masalah** | Sulitnya pencatatan pengeluaran harian di banyak dompet; aplikasi keuangan sering terasa rumit (*high cognitive load*); kurangnya peringatan anggaran dini. | Diagram sederhana alur masalah pengguna vs solusi yang ditawarkan. |
| **3** | **Tujuan & Target Pengguna** | Tujuan: antarmuka cepat, intuitif, responsif, dan aman. Target pengguna: mahasiswa, pekerja muda, dan individu yang ingin mengatur arus kas & tabungan. | Ikon persona pengguna & 3–4 kata kunci nilai produk. |
| **4** | **Arsitektur Informasi & Alur Pengguna** | Struktur 4 kelompok navigasi utama (*Utama, Kelola, Analisis, Lainnya*) mencakup 13 halaman; alur masuk (*Email/Password* & *Google OAuth*). | Bagan hierarki menu (`Sidebar` & `BottomNav`) + diagram *User Flow* catat transaksi. |
| **5** | **Desain Visual, Warna & Tipografi** | Makna warna semantik (`#2589D8` Primary, `#55B879` Pemasukan, `#E56C6C` Pengeluaran, `#E9AC49` Peringatan); mode **Terang & Gelap**; font **Plus Jakarta Sans**. | Palet warna (color swatches) beserta contoh komponen kartu Light vs Dark mode. |
| **6** | **Implementasi 8 Aturan Emas Shneiderman (Bagian 1)** | Konsistensi desain, *Shortcuts* (Quick Actions & FAB `+`), *Informative Feedback* (Toast, Spinner, Progress Bar), dan *Dialog Closure*. | Screenshot Dashboard (Quick Actions), Modal Transaksi, & Toast notifikasi. |
| **7** | **Implementasi 8 Aturan Emas Shneiderman (Bagian 2)** | *Error Prevention* (validasi form real-time), *Easy Reversal* (edit/hapus transaksi + auto-recalculate), *Locus of Control* (hide saldo, tema), *Reduce Memory Load*. | Screenshot fitur Hide Saldo (`EyeOff`), pesan validasi error form, & `ConfirmDialog`. |
| **8** | **Evaluasi Heuristik Nielsen & Desain Gerak (*Motion UX*)** | *Visibility of System Status* melalui `BrandSplash`, `TopSyncIndicator`, & `DashboardSkeleton` tanpa layar blank; dukungan aksesibilitas `prefers-reduced-motion`. | Screenshot Splash Screen, Skeleton Loading, dan transisi halaman/grafik. |
| **9** | **Desain Responsif (Desktop vs Mobile)** | Perbandingan adaptasi layout: Desktop 3-kolom + Sidebar kiri vs Mobile 1-kolom + BottomNav 5 menu & tombol tambah tengah. | Screenshot berdampingan (*side-by-side*) tampilan Desktop dan Smartphone. |
| **10** | **Demo Fitur Unggulan** | *Statistik Interaktif* (Recharts), *Anggaran & Peringatan*, *Target Tabungan*, *Kalender Keuangan*, *Transaksi Berulang*, & *Export PDF/CSV*. | Kolase 3–4 screenshot halaman Statistik, Anggaran, Kalender, & Insight. |
| **11** | **Arsitektur Sistem & Keamanan Data** | Stack teknologi (Next.js 16, React 19, Tailwind, Framer Motion, Zustand, Supabase); 9 tabel PostgreSQL + RLS; Storage `receipts`; *Offline Sync Queue*. | Diagram arsitektur Frontend ➔ State/Queue ➔ Supabase Cloud. |
| **12** | **Kesimpulan & Penutup** | Ringkasan bagaimana penerapan prinsip IMK membuat aplikasi terasa modern, nyaman, cepat, dan mudah dipelajari. Sesi tanya jawab. | QR code / link aplikasi & ucapan terima kasih. |
