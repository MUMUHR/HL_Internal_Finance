-- Migration: Enable Row Level Security (RLS) and set basic policies
-- Description: Mengaktifkan RLS pada semua tabel utama dan membatasi akses hanya untuk pengguna yang terautentikasi (login).

-- 1. Cabut akses berbahaya dari user publik (anon) yang sebelumnya diberikan
REVOKE ALL ON TABLE customers FROM anon;
REVOKE ALL ON TABLE products FROM anon;
REVOKE ALL ON TABLE transactions FROM anon;
REVOKE ALL ON TABLE transaction_lines FROM anon;

-- 2. Aktifkan RLS di semua tabel
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_lines ENABLE ROW LEVEL SECURITY;

-- 3. Buat Policies untuk memberikan akses penuh (CRUD) HANYA kepada pengguna yang sudah login (authenticated)

-- Policies untuk tabel customers
CREATE POLICY "Allow Full Access for Authenticated Users" 
ON customers 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- Policies untuk tabel products
CREATE POLICY "Allow Full Access for Authenticated Users" 
ON products 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- Policies untuk tabel transactions
CREATE POLICY "Allow Full Access for Authenticated Users" 
ON transactions 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);

-- Policies untuk tabel transaction_lines
CREATE POLICY "Allow Full Access for Authenticated Users" 
ON transaction_lines 
FOR ALL 
TO authenticated 
USING (true) 
WITH CHECK (true);
