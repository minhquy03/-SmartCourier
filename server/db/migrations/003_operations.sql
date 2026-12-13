ALTER TABLE parcels
  ADD COLUMN failure_reason text CHECK (failure_reason IS NULL OR failure_reason IN (
    'Customer unavailable',
    'Incorrect address',
    'Customer refused parcel',
    'Unable to contact customer',
    'Other'
  )),
  ADD COLUMN failure_customer_note text NOT NULL DEFAULT '' CHECK (length(failure_customer_note) <= 1000),
  ADD COLUMN failure_internal_note text NOT NULL DEFAULT '' CHECK (length(failure_internal_note) <= 2000),
  ADD COLUMN failed_attempt_at timestamptz;

CREATE TABLE parcel_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parcel_id text NOT NULL REFERENCES parcels(tracking_id) ON DELETE CASCADE,
  filename text NOT NULL CHECK (length(filename) BETWEEN 1 AND 180),
  content_type text NOT NULL CHECK (content_type IN ('image/jpeg','image/png','image/webp','application/pdf')),
  byte_size integer NOT NULL CHECK (byte_size BETWEEN 1 AND 5242880),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 5242880),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX parcel_proofs_parcel_idx ON parcel_proofs(parcel_id, created_at);

CREATE TABLE simulated_notifications (
  id bigserial PRIMARY KEY,
  parcel_id text NOT NULL REFERENCES parcels(tracking_id) ON DELETE CASCADE,
  parcel_event_id bigint NOT NULL UNIQUE REFERENCES parcel_events(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('created','in_transit','failed','delivered')),
  recipient text NOT NULL,
  channel text NOT NULL DEFAULT 'simulated' CHECK (channel = 'simulated'),
  message text NOT NULL,
  status text NOT NULL DEFAULT 'SIMULATED' CHECK (status = 'SIMULATED'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX simulated_notifications_created_idx ON simulated_notifications(created_at DESC);
CREATE INDEX simulated_notifications_parcel_idx ON simulated_notifications(parcel_id, created_at DESC);
