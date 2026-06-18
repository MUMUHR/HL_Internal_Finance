-- ============================================================================
-- HL Internal Finance: Combined Initial Database Schema & Setup
-- This file combines schema creation, table alterations, indexes, functions, 
-- and Row Level Security (RLS) setup into a single run-able script.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. INITIAL SCHEMA & TABLES
-- ----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nama TEXT NOT NULL,
  discount_lm JSONB NOT NULL DEFAULT '[]'::JSONB,
  discount_br JSONB NOT NULL DEFAULT '[]'::JSONB,
  bonus_threshold BIGINT NOT NULL DEFAULT 10000000,
  bonuses_granted INTEGER NOT NULL DEFAULT 0,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nama TEXT NOT NULL,
  harga_modal BIGINT NOT NULL DEFAULT 0,
  harga_base BIGINT NOT NULL DEFAULT 0,
  tipe TEXT NOT NULL CHECK (tipe IN ('LM', 'BR')),
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  nomor_bon TEXT NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id),
  ongkir BIGINT NOT NULL DEFAULT 0,
  deskripsi TEXT,
  is_bonus BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Piutang' CHECK (status IN ('Piutang', 'Lunas')),
  tanggal_pelunasan DATE,
  omzet_total BIGINT NOT NULL DEFAULT 0,
  laba_total BIGINT NOT NULL DEFAULT 0,
  omzet_lm BIGINT NOT NULL DEFAULT 0,
  omzet_br BIGINT NOT NULL DEFAULT 0,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_nomor_bon UNIQUE (nomor_bon)
);

CREATE TABLE transaction_lines (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_nama TEXT NOT NULL,
  product_tipe TEXT NOT NULL CHECK (product_tipe IN ('LM', 'BR')),
  harga_base BIGINT NOT NULL,
  harga_modal BIGINT NOT NULL,
  discount_steps JSONB NOT NULL DEFAULT '[]'::JSONB,
  discounted_unit_price BIGINT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  line_omzet BIGINT NOT NULL DEFAULT 0,
  line_laba BIGINT NOT NULL DEFAULT 0,
  is_bonus_item BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Basic Indexes
CREATE INDEX idx_transactions_customer_id ON transactions(customer_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_tanggal ON transactions(tanggal);
CREATE INDEX idx_transaction_lines_transaction_id ON transaction_lines(transaction_id);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Permissions untuk semua sequence di schema public
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, anon;


-- ----------------------------------------------------------------------------
-- 2. ALTERATIONS (Add bonus_claim_count)
-- ----------------------------------------------------------------------------
ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS bonus_claim_count INTEGER NOT NULL DEFAULT 1;

UPDATE transactions
  SET bonus_claim_count = CASE WHEN is_bonus = TRUE THEN 1 ELSE 0 END;


-- ----------------------------------------------------------------------------
-- 3. PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
-- Primary query pattern: active transactions ordered by date
CREATE INDEX IF NOT EXISTS idx_transactions_active_tanggal
  ON transactions(is_deleted, tanggal DESC)
  WHERE is_deleted = FALSE;

-- Customer detail page: active txs per customer by date
CREATE INDEX IF NOT EXISTS idx_transactions_customer_active
  ON transactions(customer_id, is_deleted, tanggal DESC)
  WHERE is_deleted = FALSE;

-- Dashboard & Reports: active txs by status (for Piutang/Lunas grouping)
CREATE INDEX IF NOT EXISTS idx_transactions_status_active
  ON transactions(is_deleted, status, tanggal DESC)
  WHERE is_deleted = FALSE;

-- Bonus calculation: active, non-bonus, Lunas per customer
CREATE INDEX IF NOT EXISTS idx_transactions_bonus_calc
  ON transactions(customer_id, is_deleted, is_bonus, status)
  WHERE is_deleted = FALSE AND is_bonus = FALSE AND status = 'Lunas';

-- Unique bonus bon check
CREATE INDEX IF NOT EXISTS idx_transactions_nomor_bon
  ON transactions(nomor_bon)
  WHERE is_deleted = FALSE;

-- Active customers by name (search)
CREATE INDEX IF NOT EXISTS idx_customers_active_nama
  ON customers(is_deleted, nama)
  WHERE is_deleted = FALSE;

-- Active products by type
CREATE INDEX IF NOT EXISTS idx_products_active_tipe
  ON products(is_deleted, tipe)
  WHERE is_deleted = FALSE;

-- Lines by product type (for LM/BR split reporting)
CREATE INDEX IF NOT EXISTS idx_transaction_lines_tipe
  ON transaction_lines(product_tipe);

-- Lines by bonus status
CREATE INDEX IF NOT EXISTS idx_transaction_lines_bonus
  ON transaction_lines(is_bonus_item)
  WHERE is_bonus_item = TRUE;

-- For 5-year retention queries (tanggal >= NOW() - INTERVAL '5 years')
CREATE INDEX IF NOT EXISTS idx_transactions_tanggal_range
  ON transactions(tanggal)
  WHERE is_deleted = FALSE;


-- ----------------------------------------------------------------------------
-- 4. FUNCTIONS (get_bonus_liabilities)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_bonus_liabilities()
RETURNS TABLE (
  customer_id   UUID,
  customer_nama TEXT,
  bonus_threshold BIGINT,
  bonuses_granted INT,
  accumulated_omzet BIGINT,
  bonuses_available INT
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    c.id                                           AS customer_id,
    c.nama                                         AS customer_nama,
    c.bonus_threshold::BIGINT                      AS bonus_threshold,
    c.bonuses_granted::INT                         AS bonuses_granted,
    COALESCE(SUM(t.omzet_total), 0)::BIGINT       AS accumulated_omzet,
    GREATEST(
      0,
      FLOOR(COALESCE(SUM(t.omzet_total), 0) / NULLIF(c.bonus_threshold, 0))::INT
        - c.bonuses_granted
    )::INT                                         AS bonuses_available
  FROM customers c
  LEFT JOIN transactions t
         ON t.customer_id = c.id
        AND t.is_deleted  = FALSE
        AND t.is_bonus    = FALSE
        AND t.status      = 'Lunas'
  WHERE c.is_deleted = FALSE
  GROUP BY c.id, c.nama, c.bonus_threshold, c.bonuses_granted
  HAVING GREATEST(
    0,
    FLOOR(COALESCE(SUM(t.omzet_total), 0) / NULLIF(c.bonus_threshold, 0))::INT
      - c.bonuses_granted
  ) > 0
  ORDER BY bonuses_available DESC;
$$;


-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) & POLICIES
-- ----------------------------------------------------------------------------
-- Grant basic table access to authenticated users
GRANT ALL ON TABLE customers TO authenticated;
GRANT ALL ON TABLE products TO authenticated;
GRANT ALL ON TABLE transactions TO authenticated;
GRANT ALL ON TABLE transaction_lines TO authenticated;

-- Mengaktifkan RLS pada semua tabel utama dan membatasi akses hanya untuk pengguna yang terautentikasi (login)
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_lines ENABLE ROW LEVEL SECURITY;

-- Buat Policies untuk memberikan akses penuh (CRUD) HANYA kepada pengguna yang sudah login (authenticated)
CREATE POLICY "Allow Full Access for Authenticated Users" 
ON customers FOR ALL TO authenticated 
USING (true) WITH CHECK (true);

CREATE POLICY "Allow Full Access for Authenticated Users" 
ON products FOR ALL TO authenticated 
USING (true) WITH CHECK (true);

CREATE POLICY "Allow Full Access for Authenticated Users" 
ON transactions FOR ALL TO authenticated 
USING (true) WITH CHECK (true);

CREATE POLICY "Allow Full Access for Authenticated Users" 
ON transaction_lines FOR ALL TO authenticated 
USING (true) WITH CHECK (true);
