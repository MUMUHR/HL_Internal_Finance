-- HL Internal Finance: Migration 003
-- Add bonus_claim_count column to transactions table
-- This tracks how many bonus thresholds were consumed in a single bonus bon

ALTER TABLE transactions
  ADD COLUMN IF NOT EXISTS bonus_claim_count INTEGER NOT NULL DEFAULT 1;

-- Update existing bonus transactions to have claim_count = 1 (default, backward compatible)
-- Non-bonus transactions get 0
UPDATE transactions
  SET bonus_claim_count = CASE WHEN is_bonus = TRUE THEN 1 ELSE 0 END;

-- Grant permissions
GRANT ALL ON TABLE transactions TO authenticated;
GRANT ALL ON TABLE transactions TO anon;
