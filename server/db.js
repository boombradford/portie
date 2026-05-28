import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { contentHash } from "./providers.js";

const ROOT_DIR = dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const DATA_DIR = join(ROOT_DIR, "data");
const DB_PATH = process.env.ROLESCOUT_DB_PATH || join(DATA_DIR, "rolescout.sqlite");

mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  source_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  source TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Research',
  fit_lane TEXT NOT NULL DEFAULT 'Live discovery',
  last_touch TEXT NOT NULL DEFAULT 'Live scan',
  location TEXT DEFAULT '',
  department TEXT DEFAULT '',
  provider TEXT NOT NULL,
  board_slug TEXT DEFAULT '',
  raw_id TEXT DEFAULT '',
  fetched_at TEXT DEFAULT '',
  source_url TEXT DEFAULT '',
  is_real INTEGER NOT NULL DEFAULT 1,
  description_hash TEXT DEFAULT '',
  raw_json TEXT DEFAULT '{}',
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  posting_status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gather_runs (
  id TEXT PRIMARY KEY,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  scanned_boards INTEGER NOT NULL DEFAULT 0,
  imported_boards INTEGER NOT NULL DEFAULT 0,
  total_matches INTEGER NOT NULL DEFAULT 0,
  added INTEGER NOT NULL DEFAULT 0,
  updated INTEGER NOT NULL DEFAULT 0,
  unchanged INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  elapsed_ms INTEGER NOT NULL DEFAULT 0,
  keywords_json TEXT NOT NULL DEFAULT '[]',
  boards_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS gather_failures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES gather_runs(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  board_slug TEXT NOT NULL,
  company TEXT DEFAULT '',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_observations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL REFERENCES gather_runs(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  observed_at TEXT NOT NULL,
  source_key TEXT NOT NULL,
  description_hash TEXT DEFAULT '',
  raw_json TEXT DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS status_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  reason TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS application_packets (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'draft',
  resume_variant_id TEXT DEFAULT '',
  cover_letter_id TEXT DEFAULT '',
  outreach_draft_id TEXT DEFAULT '',
  source_evidence_json TEXT NOT NULL DEFAULT '[]',
  claims_to_verify_json TEXT NOT NULL DEFAULT '[]',
  approval_status TEXT NOT NULL DEFAULT 'needs_review',
  approved_at TEXT DEFAULT '',
  approved_by TEXT DEFAULT '',
  generated_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  packet_id TEXT REFERENCES application_packets(id) ON DELETE SET NULL,
  apply_method TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'research',
  human_required_reason TEXT DEFAULT '',
  opened_at TEXT DEFAULT '',
  started_at TEXT DEFAULT '',
  submitted_at TEXT DEFAULT '',
  confirmation_number TEXT DEFAULT '',
  confirmation_url TEXT DEFAULT '',
  submitted_by TEXT DEFAULT '',
  next_action TEXT DEFAULT '',
  next_action_at TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS application_fields (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  field_label TEXT NOT NULL,
  normalized_key TEXT NOT NULL,
  input_type TEXT DEFAULT '',
  required INTEGER NOT NULL DEFAULT 0,
  proposed_value TEXT DEFAULT '',
  value_source TEXT DEFAULT '',
  confidence REAL DEFAULT 0,
  needs_human_review INTEGER NOT NULL DEFAULT 1,
  final_value TEXT DEFAULT '',
  submitted_value_hash TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS outreach_messages (
  id TEXT PRIMARY KEY,
  role_id TEXT REFERENCES roles(id) ON DELETE SET NULL,
  contact_name TEXT DEFAULT '',
  contact_title TEXT DEFAULT '',
  contact_email TEXT DEFAULT '',
  channel TEXT NOT NULL DEFAULT 'email',
  template_key TEXT DEFAULT '',
  subject_draft TEXT DEFAULT '',
  body_draft TEXT NOT NULL DEFAULT '',
  subject_final TEXT DEFAULT '',
  body_final TEXT DEFAULT '',
  approval_status TEXT NOT NULL DEFAULT 'needs_review',
  scheduled_at TEXT DEFAULT '',
  sent_at TEXT DEFAULT '',
  reply_status TEXT DEFAULT '',
  opt_out_at TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS compliance_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  action TEXT NOT NULL,
  decision TEXT NOT NULL,
  reason TEXT NOT NULL,
  human_approved INTEGER NOT NULL DEFAULT 0,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_roles_status ON roles(status);
CREATE INDEX IF NOT EXISTS idx_roles_provider_board ON roles(provider, board_slug);
CREATE INDEX IF NOT EXISTS idx_runs_started_at ON gather_runs(started_at DESC);
CREATE INDEX IF NOT EXISTS idx_observations_role ON role_observations(role_id, observed_at DESC);
CREATE INDEX IF NOT EXISTS idx_packets_role ON application_packets(role_id);
CREATE INDEX IF NOT EXISTS idx_applications_role ON applications(role_id);
CREATE INDEX IF NOT EXISTS idx_outreach_role ON outreach_messages(role_id);
CREATE INDEX IF NOT EXISTS idx_compliance_entity ON compliance_events(entity_type, entity_id);
`);

const listRolesStmt = db.prepare("SELECT * FROM roles ORDER BY datetime(last_seen_at) DESC, datetime(created_at) DESC");
const getRoleStmt = db.prepare("SELECT * FROM roles WHERE id = ?");
const getRoleBySourceKeyStmt = db.prepare("SELECT * FROM roles WHERE source_key = ?");
const insertRoleStmt = db.prepare(`
INSERT INTO roles (
  id, source_key, title, company, source, url, description, status, fit_lane, last_touch,
  location, department, provider, board_slug, raw_id, fetched_at, source_url, is_real,
  description_hash, raw_json, first_seen_at, last_seen_at, posting_status, created_at, updated_at
) VALUES (
  @id, @sourceKey, @title, @company, @source, @url, @description, @status, @fitLane, @lastTouch,
  @location, @department, @provider, @boardSlug, @rawId, @fetchedAt, @sourceUrl, @isReal,
  @descriptionHash, @rawJson, @firstSeenAt, @lastSeenAt, @postingStatus, @createdAt, @updatedAt
)
`);
const updateRoleStmt = db.prepare(`
UPDATE roles SET
  title = @title,
  company = @company,
  source = @source,
  url = @url,
  description = @description,
  fit_lane = @fitLane,
  last_touch = @lastTouch,
  location = @location,
  department = @department,
  fetched_at = @fetchedAt,
  source_url = @sourceUrl,
  is_real = @isReal,
  description_hash = @descriptionHash,
  raw_json = @rawJson,
  last_seen_at = @lastSeenAt,
  posting_status = @postingStatus,
  updated_at = @updatedAt
WHERE id = @id
`);
const updateStatusStmt = db.prepare("UPDATE roles SET status = ?, last_touch = ?, updated_at = ? WHERE id = ?");
const insertStatusEventStmt = db.prepare(
  "INSERT INTO status_events (role_id, old_status, new_status, reason, created_at) VALUES (?, ?, ?, ?, ?)",
);
const insertObservationStmt = db.prepare(`
INSERT INTO role_observations (run_id, role_id, observed_at, source_key, description_hash, raw_json)
VALUES (?, ?, ?, ?, ?, ?)
`);
const insertRunStmt = db.prepare(`
INSERT INTO gather_runs (id, started_at, keywords_json, boards_json, scanned_boards)
VALUES (?, ?, ?, ?, ?)
`);
const finishRunStmt = db.prepare(`
UPDATE gather_runs SET
  finished_at = @finishedAt,
  scanned_boards = @scannedBoards,
  imported_boards = @importedBoards,
  total_matches = @totalMatches,
  added = @added,
  updated = @updated,
  unchanged = @unchanged,
  failed = @failed,
  elapsed_ms = @elapsedMs
WHERE id = @id
`);
const insertFailureStmt = db.prepare(`
INSERT INTO gather_failures (run_id, provider, board_slug, company, message, created_at)
VALUES (?, ?, ?, ?, ?, ?)
`);
const listRunsStmt = db.prepare("SELECT * FROM gather_runs ORDER BY datetime(started_at) DESC LIMIT ?");
const listFailuresForRunStmt = db.prepare("SELECT * FROM gather_failures WHERE run_id = ? ORDER BY id ASC");

export function listRoles() {
  return listRolesStmt.all().map(rowToRole);
}

export function createManualRole(role) {
  const now = new Date().toISOString();
  const normalized = normalizeRoleForDb({
    ...role,
    provider: "manual",
    sourceKey: `manual:${contentHash(`${role.company}|${role.title}|${role.url}|${now}`)}`,
    rawId: role.rawId || "",
    fetchedAt: role.fetchedAt || now,
    sourceUrl: role.sourceUrl || "",
    descriptionHash: contentHash(role.description),
    rawJson: JSON.stringify({ source: "manual" }),
  }, now);
  insertRoleStmt.run(normalized);
  insertStatusEventStmt.run(normalized.id, null, normalized.status, "Manual role created", now);
  return rowToRole(getRoleStmt.get(normalized.id));
}

export function upsertRolesForRun(roles, runId, observedAt) {
  const stats = { added: 0, updated: 0, unchanged: 0, roleIds: [] };
  runTransaction(() => {
    for (const role of roles) {
      const sourceKey = role.sourceKey || `${role.provider}:${role.boardSlug}:${role.rawId || contentHash(role.url)}`;
      const existing = getRoleBySourceKeyStmt.get(sourceKey);

      if (!existing) {
        const normalized = normalizeRoleForDb({ ...role, sourceKey }, observedAt);
        insertRoleStmt.run(normalized);
        insertStatusEventStmt.run(normalized.id, null, normalized.status, "Discovered from gather run", observedAt);
        insertObservationStmt.run(runId, normalized.id, observedAt, sourceKey, normalized.descriptionHash, normalized.rawJson);
        stats.added += 1;
        stats.roleIds.push(normalized.id);
        continue;
      }

      const normalized = normalizeRoleForDb({
        ...role,
        id: existing.id,
        sourceKey,
        status: existing.status,
        firstSeenAt: existing.first_seen_at,
        createdAt: existing.created_at,
      }, observedAt);
      const changed = existing.description_hash !== normalized.descriptionHash || existing.url !== normalized.url;
      updateRoleStmt.run(updateRolePayload(normalized));
      insertObservationStmt.run(runId, existing.id, observedAt, sourceKey, normalized.descriptionHash, normalized.rawJson);
      stats[changed ? "updated" : "unchanged"] += 1;
      stats.roleIds.push(existing.id);
    }
  });
  return stats;
}

export function createGatherRun({ id, startedAt, keywords, boards }) {
  insertRunStmt.run(id, startedAt, JSON.stringify(keywords), JSON.stringify(boards), boards.length);
}

export function finishGatherRun(summary) {
  finishRunStmt.run(summary);
}

export function recordGatherFailures(runId, failures, createdAt) {
  runTransaction(() => {
    for (const failure of failures) {
      insertFailureStmt.run(
        runId,
        failure.board?.provider || "",
        failure.board?.slug || "",
        failure.board?.company || "",
        failure.message || "Unknown failure",
        createdAt,
      );
    }
  });
}

export function listGatherRuns(limit = 20) {
  return listRunsStmt.all(limit).map((row) => ({
    id: row.id,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    scannedBoards: row.scanned_boards,
    importedBoards: row.imported_boards,
    totalMatches: row.total_matches,
    added: row.added,
    updated: row.updated,
    unchanged: row.unchanged,
    failed: row.failed,
    elapsedMs: row.elapsed_ms,
    keywords: JSON.parse(row.keywords_json || "[]"),
    boards: JSON.parse(row.boards_json || "[]"),
    failures: listFailuresForRunStmt.all(row.id),
  }));
}

export function updateRoleStatus(id, status, reason = "Manual status update") {
  const existing = getRoleStmt.get(id);
  if (!existing) return null;
  const now = new Date().toISOString();
  updateStatusStmt.run(status, status === "Applied" ? "Today" : existing.last_touch, now, id);
  insertStatusEventStmt.run(id, existing.status, status, reason, now);
  return rowToRole(getRoleStmt.get(id));
}

export function clearRoles() {
  runTransaction(() => {
    db.prepare("DELETE FROM status_events").run();
    db.prepare("DELETE FROM role_observations").run();
    db.prepare("DELETE FROM gather_failures").run();
    db.prepare("DELETE FROM gather_runs").run();
    db.prepare("DELETE FROM roles").run();
  });
}

function runTransaction(work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = work();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function normalizeRoleForDb(role, now) {
  const firstSeenAt = role.firstSeenAt || now;
  const createdAt = role.createdAt || now;
  return {
    id: role.id,
    sourceKey: role.sourceKey,
    title: role.title || "Untitled role",
    company: role.company || "Unknown company",
    source: role.source || "Live discovery",
    url: role.url || "#",
    description: role.description || "",
    status: role.status || "Research",
    fitLane: role.fitLane || "Live discovery",
    lastTouch: role.lastTouch || "Live scan",
    location: role.location || "",
    department: role.department || "",
    provider: role.provider || "manual",
    boardSlug: role.boardSlug || "",
    rawId: role.rawId || "",
    fetchedAt: role.fetchedAt || now,
    sourceUrl: role.sourceUrl || "",
    isReal: role.isReal === false ? 0 : 1,
    descriptionHash: role.descriptionHash || contentHash(role.description),
    rawJson: role.rawJson || "{}",
    firstSeenAt,
    lastSeenAt: now,
    postingStatus: role.postingStatus || "open",
    createdAt,
    updatedAt: now,
  };
}

function updateRolePayload(role) {
  return {
    id: role.id,
    title: role.title,
    company: role.company,
    source: role.source,
    url: role.url,
    description: role.description,
    fitLane: role.fitLane,
    lastTouch: role.lastTouch,
    location: role.location,
    department: role.department,
    fetchedAt: role.fetchedAt,
    sourceUrl: role.sourceUrl,
    isReal: role.isReal,
    descriptionHash: role.descriptionHash,
    rawJson: role.rawJson,
    lastSeenAt: role.lastSeenAt,
    postingStatus: role.postingStatus,
    updatedAt: role.updatedAt,
  };
}

function rowToRole(row) {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    source: row.source,
    url: row.url,
    description: row.description,
    status: row.status,
    fitLane: row.fit_lane,
    lastTouch: row.last_touch,
    location: row.location,
    department: row.department,
    provider: row.provider,
    boardSlug: row.board_slug,
    rawId: row.raw_id,
    fetchedAt: row.fetched_at,
    sourceUrl: row.source_url,
    isReal: Boolean(row.is_real),
    descriptionHash: row.description_hash,
    sourceKey: row.source_key,
    firstSeenAt: row.first_seen_at,
    lastSeenAt: row.last_seen_at,
    postingStatus: row.posting_status,
  };
}
