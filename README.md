# HL Internal Finance - Sistem Manajemen Penjualan & Piutang

Aplikasi web modern untuk mengelola penjualan, pelanggan, produk, transaksi, dan laporan keuangan dengan perhitungan diskon bertingkat, bonus otomatis, dan pencatatan cash basis.

---

## 📖 Ringkasan Aplikasi (Penjelasan Mudah Untuk Klien / Owner)

**Apa itu HL Internal Finance?**
Aplikasi ini adalah "buku kas digital" sekaligus sistem manajemen penjualan yang dirancang khusus agar operasional bisnis berjalan lebih rapi, cepat, dan tanpa pusing. Anda tidak perlu lagi menghitung harga diskon menggunakan kalkulator atau membuka-buka buku catatan tebal untuk mencari siapa pelanggan yang belum melunasi tagihannya. Semuanya kini diurus secara otomatis!

**Apa Saja Keuntungan Menggunakan Aplikasi Ini?**
1. **Kalkulator Diskon Otomatis:** Saat Anda mencatat transaksi nota baru, sistem akan langsung menghitung total tagihan setelah dipotong diskon khusus yang dimiliki pelanggan tersebut (baik untuk tipe produk LM maupun BR) serta ongkos kirim.
2. **Pantau Hutang & Piutang Anti-Ribet:** Setiap penjualan bisa ditandai sebagai **Lunas** atau **Belum Lunas (Piutang)**. Anda bisa dengan mudah memantau pelanggan mana saja yang masih punya tunggakan dan mencatat cicilan/pelunasannya. Laba (keuntungan bersih) bisnis Anda baru akan dihitung dari uang yang benar-benar sudah diterima (*cash basis*).
3. **Sistem Bonus Loyalitas Otomatis:** Tidak perlu repot mencatat akumulasi belanja setiap orang. Sistem akan menjumlahkan total pembelanjaan pelanggan secara otomatis. Jika pembelanjaan mereka sudah mencapai target (threshold), sistem akan memberi peringatan bahwa pelanggan tersebut berhak mendapat bonus, lengkap dengan hitungannya!
4. **Laporan Keuangan Langsung Jadi:** Ingin tahu total penjualan bulan ini? Ingin melihat grafik pendapatan? Anda bisa melihat semua rangkumannya di halaman utama (*Dashboard*). Anda juga bisa men-download Laporan Keuangan dalam bentuk PDF yang rapi untuk dicetak kapan saja.

**Cara Kerjanya Sangat Sederhana:**
1. **Login** menggunakan akun Anda.
2. Daftarkan barang dagangan Anda di menu **Produk** dan data pembeli di menu **Pelanggan**.
3. Setiap kali ada orderan masuk, cukup catat di menu **Transaksi**. Sistem akan melakukan semua proses hitung-menghitung dan pembuatan laporan secara otomatis!

---

## 📋 Daftar Isi

- [Demo Credentials](#-demo-credentials)
- [Fitur Utama](#-fitur-utama)
- [Tech Stack](#-tech-stack)
- [Setup & Instalasi](#-setup--instalasi)
- [Cara Penggunaan](#-cara-penggunaan)
- [Aturan Bisnis](#-aturan-bisnis)
- [Struktur Folder](#-struktur-folder)
- [Environment Variables](#-environment-variables)

---

## 👤 Demo Credentials

**Gunakan kredensial berikut untuk login:**

|     Field     |     Value         |
|---------------|-------------------|
| **Email**     | `admin@hl.com`    |
| **Password**  | `HLFinance123`    |
---

## ✨ Fitur Utama

### 🔐 Autentikasi
- Single user login system
- Session persistence dengan Supabase
- Middleware-protected routes
- Auto logout on session expired

### 👥 Manajemen Pelanggan
- CRUD lengkap untuk master data pelanggan
- Diskon bertingkat (LM & BR)
- Threshold bonus otomatis
- Status tracking (Aktif/Tidak Aktif)
- Preview detail pelanggan dengan ringkasan transaksi

### 📦 Manajemen Produk
- CRUD produk dengan kategori LM (Lini Mitra) & BR (Brand)
- Harga modal internal
- Soft delete (riwayat tetap tersimpan)
- Filter berdasarkan tipe produk

### 📄 Manajemen Transaksi
- Buat bon penjualan baru dengan real-time calculation
- Edit & update transaksi
- Kalkulasi otomatis: subtotal, diskon, ongkir, total
- Status transaksi: Belum Lunas / Lunas
- Pencatatan pelunasan (potongan, sisa)
- Perhitungan laba berdasarkan cash basis

### 🎁 Sistem Bonus
- Deteksi otomatis bonus berdasarkan akumulasi omzet lunas
- Buat bon bonus gratis otomatis
- Tracking bonus yang sudah diberikan

### 👁️ Preview & Detail
- Customer Preview: ringkasan data pelanggan
- Dashboard Preview: overview penjualan & piutang
- Transaction Preview: detail transaksi & status
- Report Preview: laporan PDF siap download

### 📊 Laporan & Analytics
- **Per Pelanggan:** Detail transaksi dan akumulasi omzet
- **Per Tipe Produk:** Penjualan LM vs BR
- **Keseluruhan:** Summary penjualan dan laba
- **Export PDF:** Semua laporan dapat diunduh sebagai PDF
- **Filter Periode:** Laporan berdasarkan bulan/tahun

---

## 🛠️ Tech Stack

| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| **Next.js** | 16.x (App Router) | Framework React server-side rendering |
| **React** | 19.x | UI library |
| **TypeScript** | Latest | Type safety & development experience |
| **Tailwind CSS** | 3.x | Utility-first CSS framework |
| **Supabase** | 2.x | Backend PostgreSQL + Authentication |
| **jsPDF** | 2.x | Generate PDF reports |
| **Recharts** | 3.x | Data visualization & charts |
| **Lucide React** | 1.x | Icon library |

---

## 🚀 Setup & Instalasi

### Prasyarat
- Node.js ≥ 18.x
- npm atau yarn
- Akun Supabase (gratis: https://supabase.com)

### Langkah Instalasi

#### 1. **Clone / Ekstrak Project**
```bash
cd hl-finance
npm install
```

#### 2. **Buat Project Supabase**
1. Kunjungi [https://supabase.com](https://supabase.com)
2. Buat project baru
3. Salin **Project URL** dan **Anon Key** dari Settings → API

#### 3. **Konfigurasi Environment Variables**

Buat file `.env.local` di root project:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**Contoh:**
```env
NEXT_PUBLIC_SUPABASE_URL=https://abcdefg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 4. **Jalankan Database Migration**

Di Supabase Dashboard → SQL Editor:
1. Buat query baru
2. Paste seluruh isi file `supabase/migrations/00_init_database.sql`
3. Jalankan (Run)

#### 5. **Buat User Admin (Demo User)**

**Opsi A: Supabase Dashboard**
- Masuk ke Supabase Dashboard → Authentication → Users
- Klik **Add User**
- **Email:** `admin@hl.com`
- **Password:** `HLFinance123`
- ✅ Centang **Auto Confirm User**
- Klik **Create User**

**Opsi B: Supabase CLI**
```bash
supabase auth add-user --email admin@hl.com --password HLFinance123
```

#### 6. **Jalankan Development Server**
```bash
npm run dev
```

Buka browser: [http://localhost:3000](http://localhost:3000)

#### 7. **Build untuk Production**
```bash
npm run build
npm start
```

---

## 💻 Cara Penggunaan

### Login
1. Buka aplikasi di `http://localhost:3000`
2. Masuk ke halaman login
3. Gunakan email: `admin@hl.com` dan password: `HLFinance123`
4. Klik **Login**

### Dashboard
Setelah login, Anda akan melihat dashboard dengan:
- Total penjualan bulan ini
- Total piutang (belum lunas)
- Grafik penjualan harian
- Shortcut ke menu utama

### 👥 Manajemen Pelanggan

**Menu → Pelanggan**

#### Melihat Daftar Pelanggan
- Lihat semua pelanggan aktif
- Search berdasarkan nama
- Klik baris untuk melihat detail

#### Menambah Pelanggan Baru
1. Klik tombol **+ Pelanggan Baru**
2. Isi form:
   - **Nama:** Nama pelanggan
   - **Nomor Telepon:** Contact person
   - **Alamat:** Lokasi/detail
   - **Tipe Diskon:** LM atau BR
   - **Diskon 1 & 2:** Persen diskon (cascade)
   - **Threshold Bonus:** Nominal omzet untuk bonus
3. Klik **Simpan**

#### Mengedit Pelanggan
1. Klik customer yang ingin diedit
2. Klik tombol **Edit**
3. Update data sesuai kebutuhan
4. Klik **Simpan**

#### Menghapus Pelanggan
- Klik customer → Klik **Hapus**
- Data akan soft-deleted (riwayat transaksi tetap tersimpan)

### 📦 Manajemen Produk

**Menu → Produk**

#### Melihat Daftar Produk
- Lihat semua produk
- Filter berdasarkan tipe (LM/BR)
- Search berdasarkan nama

#### Menambah Produk
1. Klik **+ Produk Baru**
2. Isi form:
   - **Nama Produk:** Nama item
   - **Tipe:** LM (Lini Mitra) atau BR (Brand)
   - **Harga Modal:** HPP internal HL
   - **Stok:** Qty (optional)
3. Klik **Simpan**

#### Mengedit Produk
1. Klik produk → **Edit**
2. Update informasi
3. Klik **Simpan**

### 📄 Manajemen Transaksi

**Menu → Transaksi**

#### Melihat Daftar Transaksi
- Tampilkan semua transaksi
- Filter status (Belum Lunas / Lunas)
- Search berdasarkan no. bon atau customer

#### Membuat Transaksi Baru
1. Klik **+ Transaksi Baru**
2. Pilih **Pelanggan** dari dropdown
3. Tambah item:
   - Pilih **Produk**
   - Masukkan **Jumlah** & **Harga Jual**
   - Sistem auto-kalkulasi harga × diskon
4. Update **Ongkir** (jika ada)
5. Sistem auto-kalkulasi: Subtotal → Diskon → Total
6. Klik **Simpan**

#### Melakukan Pelunasan
1. Buka transaksi dari list (status Belum Lunas)
2. Klik tombol **Lunas/Edit**
3. Masukkan **Jumlah Pembayaran**
4. Sistem otomatis hitung: Sisa/Kembali
5. Klik **Simpan Pelunasan**
6. Status otomatis berubah menjadi **Lunas**

#### Mengedit Transaksi
- Klik transaksi → **Edit**
- Update item/ongkir
- Kalkulasi auto-update
- Klik **Simpan**

### 📊 Laporan

**Menu → Laporan**

#### Laporan Per Pelanggan
- Pilih pelanggan
- Lihat ringkasan: total transaksi, omzet lunas, hutang
- Tabel detail transaksi per bulan
- Tombol **Download PDF**

#### Laporan Per Tipe Produk
- Bandingkan penjualan LM vs BR
- Ringkasan omzet, qty, laba per tipe
- Grafik perbandingan
- Tombol **Download PDF**

#### Laporan Keseluruhan
- Summary total penjualan
- Total omzet (lunas + belum)
- Total laba (cash basis)
- Grafik trend bulanan
- Tombol **Download PDF**

### 📋 Bonus Otomatis

Sistem bonus terintegrasi:
1. **Deteksi:** Setiap transaksi lunas, sistem cek apakah mencapai threshold
2. **Otomatis:** Jika ada bonus berhak, form pre-filled untuk bon bonus gratis
3. **Tracking:** Kolom bonus_diberikan terupdate untuk mencegah double

---

## 📐 Aturan Bisnis

### 1. **Diskon Bertingkat (Cascading)**
Rumus: `Harga Jual × (1 - d1/100) × (1 - d2/100) × ...`

**Contoh:**
- Harga jual: Rp 100.000
- Diskon 1 (d1): 10%
- Diskon 2 (d2): 5%
- **Hasil:** 100.000 × 0,9 × 0,95 = **Rp 85.500**

### 2. **Cash Basis Recognition**
- Omzet & laba **hanya diakui** saat status transaksi = **Lunas**
- Transaksi "Belum Lunas" tidak masuk perhitungan laporan

### 3. **Ongkir = Pass-through**
- Ongkir tidak mempengaruhi kalkulasi laba HL
- Hanya pencatatan logistik

### 4. **Bonus Otomatis**
Formula: `floor(akumulasi_omzet_lunas / threshold) - bonus_diberikan`

**Contoh:**
- Threshold: Rp 10.000.000
- Akumulasi lunas: Rp 25.000.000
- Bonus berhak: floor(25.000.000 / 10.000.000) = 2 bonus
- Sudah diberikan: 1
- **Bonus diberikan selanjutnya:** 2 - 1 = **1 bonus**

### 5. **Soft Delete**
- Menghapus customer/produk tidak menghilangkan histori transaksi
- Data tetap terlihat di laporan & detail transaksi
- Berguna untuk audit trail

---

## 📁 Struktur Folder

```
hl-finance/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (app)/             # Authenticated routes
│   │   │   ├── customers/      # Customer management
│   │   │   ├── dashboard/      # Dashboard overview
│   │   │   ├── products/       # Product management
│   │   │   ├── transactions/   # Transaction management
│   │   │   ├── reports/        # Reports & analytics
│   │   │   └── preview/        # Preview pages
│   │   ├── login/              # Login page
│   │   ├── layout.tsx          # Root layout
│   │   └── page.tsx            # Home redirect
│   │
│   ├── components/
│   │   ├── ui/                 # Reusable UI components
│   │   │   ├── BrandPanel.tsx  # Brand display
│   │   │   ├── ClientLayout.tsx
│   │   │   ├── CustomerForm.tsx
│   │   │   ├── ProductForm.tsx
│   │   │   ├── TransactionForm.tsx
│   │   │   ├── Sidebar.tsx     # Navigation sidebar
│   │   │   ├── TopNavbar.tsx   # Top navigation
│   │   │   └── ...
│   │   ├── modals/             # Modal components
│   │   │   └── PaymentModal.tsx
│   │   └── preview/            # Preview components
│   │
│   ├── lib/
│   │   └── supabase/           # Supabase client setup
│   │       ├── client.ts       # Client-side Supabase
│   │       ├── server.ts       # Server-side Supabase
│   │       └── middleware.ts   # Auth middleware
│   │
│   ├── utils/
│   │   ├── finance.ts          # Finance calculations
│   │   └── pdf.ts              # PDF generation
│   │
│   ├── types/
│   │   ├── database.ts         # Database type definitions
│   │   ├── index.ts            # Exported types
│   │   └── preview.ts          # Preview page types
│   │
│   ├── public/                 # Static assets
│   │   └── img/
│   │
│   └── middleware.ts           # Next.js middleware
│
├── supabase/
│   └── migrations/
│       └── 00_init_database.sql    # Combined database schema, indexes, functions, & RLS
│
├── .env.local                  # Environment variables (LOCAL ONLY)
├── .env.local.example          # Example env template
├── next.config.mjs             # Next.js config
├── tailwind.config.ts          # Tailwind CSS config
├── tsconfig.json               # TypeScript config
└── package.json                # Dependencies
```

---

## ⚙️ Environment Variables

File `.env.local` harus berisi:

```env
# Supabase Configuration (REQUIRED)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

> ⚠️ **Catatan:**
> - File `.env.local` adalah **local only** (tidak di-commit ke git)
> - Gunakan `.env.local.example` sebagai template
> - Jangan commit credentials ke repository

---

## 🔧 Scripts yang Tersedia

```bash
# Development
npm run dev          # Jalankan dev server (port 3000)

# Production
npm run build        # Build untuk production
npm start            # Jalankan production server

# Linting
npm run lint         # Check code quality
```

---

## 📝 Catatan Penting

### Single User System
- Aplikasi ini dirancang untuk **1 user admin** saja
- Tidak ada multi-user authentication
- Jika ingin menambah user, update di Supabase Authentication

### Data Persistence
- Semua data tersimpan di **Supabase PostgreSQL**
- Backup otomatis dari Supabase
- Untuk backup manual: Export dari Supabase Dashboard

### Keamanan
- ✅ Credentials disimpan di `.env.local` (tidak di-commit)
- ✅ Authentication via Supabase
- ✅ Session middleware protection
- ⚠️ Jangan share kredensial via chat/email

### Performance
- Aplikasi di-optimize dengan Next.js caching
- PDF generation berjalan di client-side
- Query database sudah di-optimize dengan indexes

---

## 🐛 Troubleshooting

### **Error: "Connection refused to Supabase"**
- ✅ Cek NEXT_PUBLIC_SUPABASE_URL di `.env.local`
- ✅ Pastikan Project URL benar (copy dari Supabase Settings)

### **Error: "Unauthorized" saat login**
- ✅ Pastikan user sudah dibuat di Supabase Authentication
- ✅ Pastikan user di-confirm (Auto Confirm User ON)

### **Data tidak muncul di laporan**
- ✅ Pastikan transaksi sudah di-mark sebagai **Lunas** (cash basis)
- ✅ Filter periode sesuai dengan tanggal transaksi

### **PDF tidak generate**
- ✅ Refresh halaman
- ✅ Cek browser console untuk error message
- ✅ Pastikan file `utils/pdf.ts` tidak ada perubahan

---

## 📞 Dukungan & Pertanyaan

Untuk pertanyaan atau issue teknis:
1. Cek Supabase Dashboard untuk status project
2. Lihat browser console untuk error message
3. Cek file `.env.local` sudah sesuai

---

## 📄 Lisensi & Copyright

Internal project for HL Company. All rights reserved.

---

**Last Updated:** June 2026  
**Version:** 0.1.0
