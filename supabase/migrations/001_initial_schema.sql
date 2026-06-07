-- HL Internal Finance: Complete Database Schema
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

CREATE INDEX idx_transactions_customer_id ON transactions(customer_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_tanggal ON transactions(tanggal);
CREATE INDEX idx_transaction_lines_transaction_id ON transaction_lines(transaction_id);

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

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auth_customers_select" ON customers FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_customers_insert" ON customers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_customers_update" ON customers FOR UPDATE TO authenticated USING (true);

CREATE POLICY "auth_products_select" ON products FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_products_insert" ON products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_products_update" ON products FOR UPDATE TO authenticated USING (true);

CREATE POLICY "auth_transactions_select" ON transactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_transactions_insert" ON transactions FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_transactions_update" ON transactions FOR UPDATE TO authenticated USING (true);

CREATE POLICY "auth_lines_select" ON transaction_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_lines_insert" ON transaction_lines FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_lines_update" ON transaction_lines FOR UPDATE TO authenticated USING (true);
CREATE POLICY "auth_lines_delete" ON transaction_lines FOR DELETE TO authenticated USING (true);
