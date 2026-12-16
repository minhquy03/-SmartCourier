-- Add optional customer contact email and expanded driver profile details.
-- Existing records are not backfilled or rewritten; legacy driver addresses
-- remain NULL and are shown as "Not recorded" until an Admin updates them.

ALTER TABLE parcels
  ADD COLUMN recipient_email text,
  ADD CONSTRAINT parcels_recipient_email_format_check
    CHECK (recipient_email IS NULL OR (length(recipient_email) <= 254 AND recipient_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'));

ALTER TABLE drivers
  ADD COLUMN email text,
  ADD COLUMN address text,
  ADD COLUMN portrait_content bytea,
  ADD COLUMN portrait_content_type text,
  ADD CONSTRAINT drivers_email_format_check
    CHECK (email IS NULL OR (length(email) <= 254 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  ADD CONSTRAINT drivers_address_length_check
    CHECK (address IS NULL OR length(trim(address)) BETWEEN 1 AND 500),
  ADD CONSTRAINT drivers_portrait_pair_check
    CHECK ((portrait_content IS NULL AND portrait_content_type IS NULL) OR
           (portrait_content IS NOT NULL AND portrait_content_type IN ('image/jpeg','image/png','image/webp') AND octet_length(portrait_content) BETWEEN 1 AND 2097152));
