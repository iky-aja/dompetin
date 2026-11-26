# PANDUAN PENGATURAN SUPABASE — DOMPETACU

Dokumen ini memuat panduan lengkap fondasi database Supabase untuk aplikasi pencatatan keuangan pribadi **DOMPETACU**.

---

## 1. Daftar Environment Variables

Untuk menghubungkan aplikasi dengan Supabase, buat file `.env.local` di root project dengan menyalin template dari `.env.example`:

```env
# URL project Supabase Anda (didapat dari: Project Settings > API)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxxxxx.supabase.co

# Supabase Anonymous Key (didapat dari: Project Settings > API)
# Aman digunakan di browser karena seluruh akses dibatasi oleh Row Level Security (RLS)
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> ⚠️ **PERINGATAN KEAMANAN:**
> Jangan pernah memasukkan `service_role key` ke dalam file `.env.local` atau ke kode frontend! `service_role key` dapat menembus RLS dan hanya boleh digunakan di backend server terisolasi.

---

## 2. Struktur Tabel Database

Terdapat 9 tabel utama di skema `public` yang dirancang untuk mendukung seluruh fitur DOMPETACU:

| No | Nama Tabel | Deskripsi & Fungsi | Kolom Kunci |
| :---: | :--- | :--- | :--- |
| 1 | **`profiles`** | Menyimpan profil pengguna, preferensi tema, mata uang, dan pengaturan notifikasi. Terhubung langsung dengan `auth.users`. | `id` (FK -> `auth.users.id`), `name`, `currency`, `show_balance` |
| 2 | **`wallets`** | Menyimpan akun keuangan pengguna (Tunai, Bank BCA/Mandiri, E-Wallet GoPay/OVO, dll.). | `id`, `user_id`, `name`, `type`, `initial_balance` |
| 3 | **`categories`** | Kategori transaksi. Mendukung kategori global bawaan sistem (`user_id IS NULL`) dan kategori kustom buatan pengguna (`user_id = auth.uid()`). | `id`, `user_id`, `name`, `type`, `is_default` |
| 4 | **`transactions`** | Catatan arus kas: Pemasukan, Pengeluaran, Transfer antar dompet, dan aktivitas Tabungan. | `id`, `user_id`, `wallet_id`, `category_id`, `type`, `amount`, `date` |
| 5 | **`budgets`** | Penetapan pagu batas pengeluaran bulanan per kategori. Dilengkapi batasan unik `(user_id, category_id, period)`. | `id`, `user_id`, `category_id`, `amount`, `period` |
| 6 | **`savings_goals`** | Target tabungan / impian (dana darurat, liburan, gadget, dll.) lengkap dengan target nominal dan tenggat waktu (deadline). | `id`, `user_id`, `name`, `target_amount`, `deadline` |
| 7 | **`savings_entries`** | Catatan mutasi dana ke dalam atau keluar dari target tabungan (deposit/withdraw). | `id`, `goal_id`, `wallet_id`, `type`, `amount`, `date` |
| 8 | **`recurrings`** | Jadwal transaksi rutin / berulang (harian, mingguan, bulanan, tahunan) untuk pembayaran tagihan otomatis. | `id`, `user_id`, `wallet_id`, `amount`, `frequency`, `active` |
| 9 | **`notifications`** | Notifikasi in-app untuk pengguna (peringatan overbudget, tagihan rutin, pencapaian tabungan). | `id`, `user_id`, `type`, `title`, `message`, `read` |

---

## 3. Relasi Antar Tabel

```
auth.users (Supabase Auth)
    │
    ▼ (1 : 1, on delete cascade)
public.profiles
    ├──< public.wallets (1 : N)
    ├──< public.categories (1 : N, nullable for default)
    ├──< public.savings_goals (1 : N)
    │         └──< public.savings_entries (1 : N)
    ├──< public.budgets (1 : N, link to categories)
    ├──< public.transactions (1 : N, link to wallets, categories, savings_goals)
    ├──< public.recurrings (1 : N, link to wallets, categories)
    └──< public.notifications (1 : N)
```

---

## 4. Kebijakan Row Level Security (RLS)

Setiap tabel diaktifkan RLS (`ENABLE ROW LEVEL SECURITY`) dengan aturan ketat:

1. **Akses Data Milik Sendiri:**
   - Seluruh operasi `SELECT`, `INSERT`, `UPDATE`, dan `DELETE` hanya diizinkan jika `auth.uid() = user_id`.
2. **Kategori Default:**
   - Kategori dengan `user_id IS NULL` dapat dibaca (`SELECT`) oleh semua pengguna yang sudah login (`TO authenticated`).
   - Kategori default tidak dapat diubah (`UPDATE`) atau dihapus (`DELETE`) oleh pengguna biasa (`is_default = false`).
3. **Savings Entries:**
   - Operasi pada `savings_entries` dilindungi dengan memeriksa kepemilikan parent goal (`EXISTS (SELECT 1 FROM savings_goals WHERE ... AND user_id = auth.uid())`).
4. **Trigger Otomatis Pembuatan Profil:**
   - Disediakan trigger PostgreSQL `on_auth_user_created` yang secara otomatis membuat baris profil baru di `public.profiles` sesaat setelah pengguna berhasil mendaftar melalui email maupun Google OAuth.

---

## 5. Supabase Storage (Bukti Transaksi)

- **Nama Bucket:** `receipts` (Private).
- **Maksimal Ukuran:** 5 MB per file.
- **Tipe File yang Diizinkan:** JPEG, PNG, WEBP, PDF.
- **Kebijakan Akses (Storage RLS):**
  - File disimpan dengan struktur path: `{user_id}/{filename}`.
  - Pengguna hanya diizinkan mengunggah, membaca, memperbarui, dan menghapus file jika nama folder pertama pada path cocok dengan `auth.uid()`.

---

## 6. Langkah Menjalankan Migration di Supabase

1. Buka dashboard project Anda di [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Pilih project Supabase Anda.
3. Di bilah navigasi kiri, pilih menu **SQL Editor**.
4. Klik tombol **New query**.
5. Buka file migration di project lokal Anda:  
   `supabase/migrations/20241126_init_dompetacu_schema.sql`
6. Salin seluruh isi file tersebut dan tempelkan ke SQL Editor di Supabase.
7. Klik tombol **Run** (atau tekan `Ctrl + Enter`).
8. Periksa tab **Table Editor** untuk memastikan ke-9 tabel dan bucket storage `receipts` telah berhasil terbentuk.
