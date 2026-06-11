-- HL Internal Finance: Performance Indexes & Query Optimization
-- Migration 002 — Run after 001_initial_schema.sql

-- ─── COMPOSITE INDEXES FOR TRANSACTIONS ─────────────────────────────────────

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

-- ─── COMPOSITE INDEXES FOR CUSTOMERS ────────────────────────────────────────

-- Active customers by name (search)
CREATE INDEX IF NOT EXISTS idx_customers_active_nama
  ON customers(is_deleted, nama)
  WHERE is_deleted = FALSE;

-- ─── COMPOSITE INDEXES FOR PRODUCTS ─────────────────────────────────────────

-- Active products by type
CREATE INDEX IF NOT EXISTS idx_products_active_tipe
  ON products(is_deleted, tipe)
  WHERE is_deleted = FALSE;

-- ─── TRANSACTION LINES ───────────────────────────────────────────────────────

-- Lines by product type (for LM/BR split reporting)
CREATE INDEX IF NOT EXISTS idx_transaction_lines_tipe
  ON transaction_lines(product_tipe);

-- Lines by bonus status
CREATE INDEX IF NOT EXISTS idx_transaction_lines_bonus
  ON transaction_lines(is_bonus_item)
  WHERE is_bonus_item = TRUE;

-- ─── DATA RETENTION — DATE RANGE INDEX ───────────────────────────────────────

-- For 5-year retention queries (tanggal >= NOW() - INTERVAL '5 years')
CREATE INDEX IF NOT EXISTS idx_transactions_tanggal_range
  ON transactions(tanggal)
  WHERE is_deleted = FALSE;
