# HL Internal Finance

Sistem Manajemen Penjualan & Piutang untuk bisnis HL.

## Tech Stack
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Supabase** (PostgreSQL + Auth)

## Setup & Instalasi

### 1. Clone / Ekstrak project

```bash
cd hl-internal-finance
npm install
```

### 2. Buat Project Supabase

1. Pergi ke [https://supabase.com](https://supabase.com) dan buat project baru
2. Salin **Project URL** dan **Anon Key** dari Settings → API

### 3. Konfigurasi Environment Variables

Buat file `.env.local` di root project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Jalankan Database Migration

Di Supabase Dashboard → SQL Editor, paste dan jalankan seluruh isi file:

```
supabase/migrations/001_initial_schema.sql
```

### 5. Buat User Admin (Single User)

Di Supabase Dashboard → Authentication → Users → Add User:

- **Email:** `admin@hl.com`
- **Password:** `HLFinance2024!` *(ganti sesuai keinginan)*
- Centang **Auto Confirm User**

> Atau gunakan Supabase CLI:
> ```bash
> supabase auth add-user --email admin@hl.com --password HLFinance2024!
> ```

### 6. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

### 7. Build untuk Production

```bash
npm run build
npm start
```

## Demo Credentials

| Field    | Value              |
|----------|--------------------|
| Email    | `admin@hl.com`     |
| Password | `HLFinance2024!`   |

*(Sesuaikan dengan akun yang dibuat di langkah 5)*

## Fitur

| Modul | Keterangan |
|-------|-----------|
| 🔐 Auth | Login single-user, sesi persisten |
| 👥 Pelanggan | CRUD + diskon bertingkat LM/BR + threshold bonus |
| 📦 Produk | CRUD + tipe LM/BR + harga modal internal |
| 📄 Transaksi | Buat/edit bon, kalkulasi real-time, pelunasan |
| 🎁 Bonus | Deteksi otomatis, bon bonus gratis |
| 📊 Detail Pelanggan | Rekap per bulan, pelunasan massal/satuan |
| 📈 Laporan | Per pelanggan/tipe/keseluruhan + download PDF |

## Aturan Bisnis Utama

- **Diskon Bertingkat (Cascading):** `Harga × (1 - d1/100) × (1 - d2/100) × ...`
- **Cash Basis:** Omzet & laba diakui hanya saat status = Lunas
- **Ongkir = Pass-through:** Tidak mempengaruhi Laba HL
- **Bonus:** `floor(akumulasi_omzet_lunas / threshold) - bonus_diberikan`
- **Soft Delete:** Hapus customer/produk tidak menghilangkan histori

## Struktur Folder

```
src/
├── app/
│   ├── (app)/            # Route group (authenticated)
│   │   ├── dashboard/
│   │   ├── customers/
│   │   ├── products/
│   │   ├── transactions/
│   │   └── reports/
│   └── login/
├── components/
│   ├── ui/               # Reusable UI components
│   └── modals/           # Modal dialogs
├── lib/supabase/         # Supabase client (browser/server/middleware)
├── types/                # TypeScript types
└── utils/
    ├── finance.ts        # Kalkulasi keuangan (single source of truth)
    └── pdf.ts            # PDF generation
```
