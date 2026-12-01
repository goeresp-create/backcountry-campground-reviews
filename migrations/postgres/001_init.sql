-- PostgreSQL equivalent of the community schema in src/server/db.ts (for moving off SQLite,
-- e.g. to Supabase/Neon). Campground reference data stays in version-controlled JSON.
BEGIN;
CREATE TABLE contributions (
  id uuid PRIMARY KEY,
  campground_slug text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('photos','facilities','correction','new-campground')),
  visit_month char(7),
  facilities_json jsonb,
  message text,
  contributor_name text,
  contributor_email text,
  consent_licence boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  moderator_note text,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  moderated_at timestamptz
);
CREATE INDEX idx_contrib_status ON contributions(status, created_at);
CREATE INDEX idx_contrib_cg ON contributions(campground_slug);

CREATE TABLE photos (
  id uuid PRIMARY KEY,
  contribution_id uuid NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
  campground_slug text NOT NULL,
  category text NOT NULL,
  caption text,
  width int, height int, bytes int,
  storage_key text,               -- object storage key (S3/R2/Supabase Storage) instead of local file
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','removed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_photos_cg ON photos(campground_slug, status);

CREATE TABLE reviews (
  id uuid PRIMARY KEY,
  campground_slug text NOT NULL,
  visit_month char(7) NOT NULL,
  scenery smallint, privacy smallint, tent_pads smallint, cooking smallint, food_storage smallint,
  overall smallint NOT NULL CHECK (overall BETWEEN 1 AND 5),
  body text NOT NULL,
  author_name text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','removed')),
  helpful_count int NOT NULL DEFAULT 0,
  ip_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  moderated_at timestamptz
);
CREATE INDEX idx_reviews_cg ON reviews(campground_slug, status);
CREATE INDEX idx_reviews_status ON reviews(status, created_at);

CREATE TABLE votes (
  review_id uuid NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  voter_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (review_id, voter_hash)
);

CREATE TABLE reports (
  id uuid PRIMARY KEY,
  target_type text NOT NULL CHECK (target_type IN ('review','photo','campground','copyright')),
  target_id text NOT NULL,
  reason text NOT NULL,
  details text,
  reporter_email text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE rate_limits (key text PRIMARY KEY, window_start bigint NOT NULL, count int NOT NULL);

CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  actor text NOT NULL,
  action text NOT NULL,
  target text,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
