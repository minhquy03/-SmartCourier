-- Nullable delivery dates are intentionally not backfilled: legacy timestamps
-- do not reliably identify scheduled or actual delivery times.
ALTER TABLE parcels
  ADD COLUMN estimated_delivery_at timestamptz,
  ADD COLUMN delivered_at timestamptz;

CREATE INDEX parcels_estimated_delivery_idx
  ON parcels (estimated_delivery_at)
  WHERE estimated_delivery_at IS NOT NULL;
