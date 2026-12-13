CREATE TYPE user_role AS ENUM ('admin', 'dispatcher', 'driver', 'customer');
CREATE TYPE parcel_status AS ENUM ('Pending', 'Out for Delivery', 'Delivered', 'Failed');

CREATE TABLE drivers (
  id text PRIMARY KEY,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  phone text NOT NULL DEFAULT '' CHECK (length(trim(phone)) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX drivers_phone_normalized_unique ON drivers (regexp_replace(phone, '[^0-9+]', '', 'g')) WHERE regexp_replace(phone, '[^0-9+]', '', 'g') <> '';

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role user_role NOT NULL,
  driver_id text UNIQUE REFERENCES drivers(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (role <> 'driver' OR driver_id IS NOT NULL),
  CHECK (role = 'driver' OR driver_id IS NULL)
);

CREATE TABLE parcels (
  tracking_id text PRIMARY KEY CHECK (length(trim(tracking_id)) BETWEEN 1 AND 100),
  recipient text NOT NULL CHECK (length(trim(recipient)) BETWEEN 1 AND 160),
  phone text NOT NULL CHECK (length(trim(phone)) BETWEEN 1 AND 40),
  destination text NOT NULL CHECK (length(trim(destination)) BETWEEN 1 AND 500),
  status parcel_status NOT NULL DEFAULT 'Pending',
  driver_id text REFERENCES drivers(id) ON DELETE RESTRICT,
  customer_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX parcels_tracking_id_normalized_unique ON parcels (lower(tracking_id));
CREATE INDEX parcels_status_idx ON parcels(status);
CREATE INDEX parcels_driver_idx ON parcels(driver_id);
CREATE INDEX parcels_updated_idx ON parcels(updated_at DESC);

CREATE TABLE parcel_events (
  id bigserial PRIMARY KEY,
  parcel_id text NOT NULL REFERENCES parcels(tracking_id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('status', 'assignment', 'created', 'note')),
  status parcel_status,
  driver_name_snapshot text,
  description text NOT NULL DEFAULT '',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  CHECK ((event_type = 'status' AND status IS NOT NULL) OR event_type <> 'status')
);
CREATE INDEX parcel_events_parcel_time_idx ON parcel_events(parcel_id, occurred_at, id);

CREATE TABLE ratings (
  id text PRIMARY KEY,
  parcel_id text NOT NULL UNIQUE REFERENCES parcels(tracking_id) ON DELETE CASCADE,
  driver_id text REFERENCES drivers(id) ON DELETE SET NULL,
  driver_name_snapshot text NOT NULL DEFAULT '',
  value integer NOT NULL CHECK (value BETWEEN 1 AND 5),
  feedback text NOT NULL DEFAULT '' CHECK (length(feedback) <= 2000),
  submitted_at timestamptz NOT NULL DEFAULT now(),
  customer_user_id uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX ratings_driver_idx ON ratings(driver_id);

CREATE TABLE schema_migrations (
  filename text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

