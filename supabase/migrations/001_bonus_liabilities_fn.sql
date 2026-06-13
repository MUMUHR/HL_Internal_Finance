-- ============================================================
-- Migration: get_bonus_liabilities()
-- Purpose: Aggregates accumulated omzet per customer for bonus
--          liability calculation. Replaces in-memory JS loop
--          in dashboard that fetched ALL lunas transactions.
-- Run this in Supabase SQL Editor.
-- ============================================================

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
