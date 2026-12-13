ALTER TABLE parcels
  ADD COLUMN public_tracking_token text;

CREATE UNIQUE INDEX parcels_public_tracking_token_unique
  ON parcels(public_tracking_token)
  WHERE public_tracking_token IS NOT NULL;
