import "server-only";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Community database (SQLite via Node's built-in node:sqlite — no native build step).
 * Campground reference data lives in version-controlled JSON (data/generated); this database
 * only holds community submissions, votes, reports and the audit log.
 * The SQL is deliberately portable to PostgreSQL (see migrations/postgres/001_init.sql).
 */
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR)
  : path.join(process.cwd(), "data", "runtime");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS contributions (
    id TEXT PRIMARY KEY,
    campground_slug TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('photos','facilities','correction','new-campground')),
    visit_month TEXT,
    facilities_json TEXT,
    message TEXT,
    contributor_name TEXT,
    contributor_email TEXT,
    consent_licence INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
    moderator_note TEXT,
    ip_hash TEXT,
    created_at TEXT NOT NULL,
    moderated_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_contrib_status ON contributions(status, created_at);
  CREATE INDEX IF NOT EXISTS idx_contrib_cg ON contributions(campground_slug);

  CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY,
    contribution_id TEXT NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
    campground_slug TEXT NOT NULL,
    category TEXT NOT NULL,
    caption TEXT,
    width INTEGER, height INTEGER, bytes INTEGER,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','removed')),
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_photos_cg ON photos(campground_slug, status);

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    campground_slug TEXT NOT NULL,
    visit_month TEXT NOT NULL,
    scenery INTEGER, privacy INTEGER, tent_pads INTEGER, cooking INTEGER, food_storage INTEGER, overall INTEGER,
    body TEXT NOT NULL,
    author_name TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','removed')),
    helpful_count INTEGER NOT NULL DEFAULT 0,
    ip_hash TEXT,
    created_at TEXT NOT NULL,
    moderated_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_reviews_cg ON reviews(campground_slug, status);
  CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status, created_at);

  CREATE TABLE IF NOT EXISTS votes (
    review_id TEXT NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    voter_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (review_id, voter_hash)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    target_type TEXT NOT NULL CHECK (target_type IN ('review','photo','campground','copyright')),
    target_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    details TEXT,
    reporter_email TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    window_start INTEGER NOT NULL,
    count INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    target TEXT,
    details TEXT,
    created_at TEXT NOT NULL
  );`,
];

let _db: DatabaseSync | null = null;

export function db(): DatabaseSync {
  if (_db) return _db;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(DATA_DIR, "community.sqlite"));
  d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;");
  d.exec("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)");
  const row = d.prepare("SELECT MAX(version) AS v FROM schema_migrations").get() as { v: number | null };
  const current = row?.v ?? 0;
  MIGRATIONS.forEach((sql, i) => {
    const version = i + 1;
    if (version <= current) return;
    d.exec("BEGIN");
    try {
      d.exec(sql);
      d.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(version, new Date().toISOString());
      d.exec("COMMIT");
    } catch (e) {
      d.exec("ROLLBACK");
      throw e;
    }
  });
  _db = d;
  return d;
}

export const nowIso = () => new Date().toISOString();

export function audit(actor: string, action: string, target?: string, details?: unknown) {
  db()
    .prepare("INSERT INTO audit_log (actor, action, target, details, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(actor, action, target ?? null, details === undefined ? null : JSON.stringify(details), nowIso());
}
