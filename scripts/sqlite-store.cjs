"use strict";

const { DatabaseSync } = require("node:sqlite");
const { createHash } = require("node:crypto");
const { mkdirSync } = require("node:fs");
const { dirname, resolve } = require("node:path");

const { searchSourceFields: metricFields } = require("../scout90-search-data.js");

const profilesPath = "jogadores/perfis.json";
const editionPathPattern = /^(brasileirao-serie-a-2026\.json|dados\/[a-z0-9-]+\/consolidado\.json)$/;

function canonicalJson(value) {
  return JSON.stringify(value, (_key, item) => {
    if (item === null || typeof item !== "object" || Array.isArray(item)) return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  });
}

function hash(value) {
  return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function validId(id) {
  return Number.isSafeInteger(id) && id > 0;
}

function rowKey(row) {
  if (!validId(row?.player?.id) || !validId(row?.team?.id) ||
      typeof row.player.name !== "string" || typeof row.team.name !== "string") {
    throw new Error("Registro sem jogador ou clube válido.");
  }
  return `${row.player.id}/${row.team.id}`;
}

function profileKey(profile) {
  if (!validId(profile?.id) || typeof profile.name !== "string") throw new Error("Perfil sem jogador válido.");
  return String(profile.id);
}

function validateUnique(rows, keyOf) {
  const keys = new Set();
  for (const row of rows) {
    const key = keyOf(row);
    if (keys.has(key)) throw new Error(`Registro duplicado no mesmo lote: ${key}`);
    keys.add(key);
  }
}

function normalizedOptions({ cutoff, source, mode = "full" } = {}) {
  if (mode !== "full" && mode !== "incremental") throw new Error("Modo de importação inválido.");
  if (typeof cutoff !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2}))?$/.test(cutoff)) {
    throw new Error("Data de corte deve estar em formato ISO, com fuso horário quando houver hora.");
  }
  const date = new Date(cutoff);
  const calendarDate = new Date(cutoff.slice(0, 10));
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(calendarDate.getTime()) ||
      calendarDate.toISOString().slice(0, 10) !== cutoff.slice(0, 10)) {
    throw new Error("Data de corte inválida.");
  }
  if (source == null || (typeof source === "string" && !source.trim())) throw new Error("Fonte da importação obrigatória.");
  return { cutoff: date.toISOString(), source, mode };
}

function combineRows(previousRows, incomingRows, keyOf, mode) {
  if (mode === "full") return incomingRows;
  const combined = new Map(previousRows.map(row => [keyOf(row), row]));
  for (const row of incomingRows) combined.set(keyOf(row), row);
  return [...combined.values()];
}

function openStore(path) {
  if (path !== ":memory:") mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000");
  const metricColumns = metricFields.map(field => `"${field}" REAL GENERATED ALWAYS AS (
    CASE WHEN json_type(payload, '$.${field}') IN ('integer', 'real') THEN json_extract(payload, '$.${field}') ELSE NULL END
  ) VIRTUAL`).join(",\n");
  db.exec(`
    CREATE TABLE IF NOT EXISTS edition (
      id INTEGER PRIMARY KEY,
      path TEXT UNIQUE NOT NULL,
      competition TEXT NOT NULL COLLATE NOCASE,
      season TEXT NOT NULL COLLATE NOCASE,
      metadata TEXT NOT NULL CHECK(json_valid(metadata)),
      catalog_entry TEXT NOT NULL CHECK(json_valid(catalog_entry)),
      UNIQUE(competition, season)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS player_stat (
      edition_id INTEGER NOT NULL REFERENCES edition(id),
      player_id INTEGER NOT NULL,
      team_id INTEGER NOT NULL,
      ordinal INTEGER NOT NULL,
      payload TEXT NOT NULL CHECK(json_valid(payload)),
      ${metricColumns},
      PRIMARY KEY(edition_id, player_id, team_id)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS player_stat_player ON player_stat(player_id, edition_id);
    CREATE INDEX IF NOT EXISTS player_stat_team ON player_stat(team_id, edition_id);
    CREATE INDEX IF NOT EXISTS player_stat_order ON player_stat(edition_id, ordinal);
    CREATE INDEX IF NOT EXISTS player_stat_minutes ON player_stat(edition_id, minutesPlayed);
    CREATE TABLE IF NOT EXISTS player_profile (
      player_id INTEGER PRIMARY KEY,
      ordinal INTEGER NOT NULL,
      payload TEXT NOT NULL CHECK(json_valid(payload))
    ) STRICT;
    CREATE INDEX IF NOT EXISTS player_profile_order ON player_profile(ordinal);
    CREATE TABLE IF NOT EXISTS revision (
      id INTEGER PRIMARY KEY,
      path TEXT NOT NULL,
      cutoff TEXT NOT NULL,
      source TEXT NOT NULL CHECK(json_valid(source)),
      mode TEXT NOT NULL CHECK(mode IN ('full','incremental')),
      input_hash TEXT NOT NULL,
      hash TEXT NOT NULL,
      snapshot TEXT NOT NULL CHECK(json_valid(snapshot)),
      catalog_entry TEXT CHECK(json_valid(catalog_entry)),
      UNIQUE(path, cutoff)
    ) STRICT;
  `);

  const statements = {
    findEdition: db.prepare("SELECT * FROM edition WHERE path=?"),
    findEditionIdentity: db.prepare("SELECT path FROM edition WHERE competition=? AND season=?"),
    putEdition: db.prepare(`INSERT INTO edition(path, competition, season, metadata, catalog_entry) VALUES(?,?,?,?,?)
      ON CONFLICT(path) DO UPDATE SET metadata=excluded.metadata, catalog_entry=excluded.catalog_entry`),
    stats: db.prepare("SELECT payload FROM player_stat WHERE edition_id=? ORDER BY ordinal"),
    putStat: db.prepare(`INSERT INTO player_stat(edition_id, player_id, team_id, ordinal, payload) VALUES(?,?,?,?,?)
      ON CONFLICT(edition_id, player_id, team_id) DO UPDATE SET ordinal=excluded.ordinal, payload=excluded.payload
      WHERE ordinal<>excluded.ordinal OR payload<>excluded.payload`),
    deleteStat: db.prepare("DELETE FROM player_stat WHERE edition_id=? AND player_id=? AND team_id=?"),
    profiles: db.prepare("SELECT payload FROM player_profile ORDER BY ordinal"),
    putProfile: db.prepare(`INSERT INTO player_profile(player_id, ordinal, payload) VALUES(?,?,?)
      ON CONFLICT(player_id) DO UPDATE SET ordinal=excluded.ordinal, payload=excluded.payload
      WHERE ordinal<>excluded.ordinal OR payload<>excluded.payload`),
    deleteProfile: db.prepare("DELETE FROM player_profile WHERE player_id=?"),
    latest: db.prepare("SELECT id, cutoff, input_hash, hash FROM revision WHERE path=? ORDER BY cutoff DESC LIMIT 1"),
    putRevision: db.prepare(`INSERT INTO revision(path, cutoff, source, mode, input_hash, hash, snapshot, catalog_entry)
      VALUES(?,?,?,?,?,?,?,?)`)
  };

  function transact(work) {
    if (db.isTransaction) return work();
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

  function get(path) {
    const edition = statements.findEdition.get(path);
    if (!edition) return null;
    return {
      ...JSON.parse(edition.metadata),
      results: statements.stats.all(edition.id).map(row => JSON.parse(row.payload))
    };
  }

  function getProfiles() {
    return statements.latest.get(profilesPath)
      ? statements.profiles.all().map(row => JSON.parse(row.payload)) : null;
  }

  function importRevision(path, doc, entry, options, received, apply) {
    const { cutoff, source, mode } = normalizedOptions(options);
    const inputHash = hash({ doc, entry, mode, source });
    return transact(() => {
      const latest = statements.latest.get(path);
      if (latest && cutoff < latest.cutoff) throw new Error(`Corte anterior ao último registro: ${path}`);
      if (latest && cutoff === latest.cutoff) {
        if (inputHash !== latest.input_hash) throw new Error(`Conflito de dados no mesmo corte: ${path}`);
        return { path, changed: 0, received, hash: latest.hash, revision: latest.id, idempotent: true };
      }
      const { changed, snapshot, catalogEntry } = apply(mode);
      const snapshotHash = hash(snapshot);
      const revision = statements.putRevision.run(path, cutoff, canonicalJson(source), mode, inputHash, snapshotHash,
        JSON.stringify(snapshot), catalogEntry == null ? null : JSON.stringify(catalogEntry)).lastInsertRowid;
      return { path, changed, received, hash: snapshotHash, revision, idempotent: false };
    });
  }

  function importOne(doc, entry, options) {
    if (doc?.format !== "scout90-competition" || doc.version !== 1 ||
        typeof doc.competition !== "string" || !doc.competition.trim() ||
        typeof doc.season !== "string" || !doc.season.trim() || !Array.isArray(doc.results) || !doc.results.length) {
      throw new Error("Formato ou metadados da base inválidos.");
    }
    if (!editionPathPattern.test(entry?.path) || entry.competition !== doc.competition || entry.season !== doc.season) {
      throw new Error("Base não corresponde ao catálogo ou caminho inválido.");
    }
    validateUnique(doc.results, rowKey);
    return importRevision(entry.path, doc, entry, options, doc.results.length, mode => {
      const existing = statements.findEditionIdentity.get(doc.competition, doc.season);
      if (existing && existing.path !== entry.path) throw new Error("Edição já possui outro caminho no catálogo.");
      const oldEdition = statements.findEdition.get(entry.path);
      if (oldEdition && (oldEdition.competition !== doc.competition || oldEdition.season !== doc.season)) {
        throw new Error("Caminho já está associado a outra edição.");
      }
      const oldDoc = get(entry.path);
      const oldRows = oldDoc?.results ?? [];
      const results = combineRows(oldRows, doc.results, rowKey, mode);
      const snapshot = mode === "incremental" ? { ...oldDoc, ...doc, results } : doc;
      const catalogEntry = mode === "incremental" && oldEdition ? { ...JSON.parse(oldEdition.catalog_entry), ...entry } : entry;
      // A placeholder keeps the property order of the source JSON when it is reconstructed.
      const metadata = { ...snapshot, results: null };
      statements.putEdition.run(entry.path, doc.competition, doc.season, JSON.stringify(metadata), JSON.stringify(catalogEntry));
      const edition = statements.findEdition.get(entry.path);
      const retained = new Set(results.map(rowKey));
      let changed = 0;
      for (const row of oldRows) {
        if (!retained.has(rowKey(row))) changed += statements.deleteStat.run(edition.id, row.player.id, row.team.id).changes;
      }
      for (const [ordinal, row] of results.entries()) {
        changed += statements.putStat.run(edition.id, row.player.id, row.team.id, ordinal, JSON.stringify(row)).changes;
      }
      return { changed, snapshot, catalogEntry };
    });
  }

  function importProfiles(doc, options) {
    if (!Array.isArray(doc) || !doc.length) throw new Error("Formato de perfis inválido.");
    validateUnique(doc, profileKey);
    return importRevision(profilesPath, doc, null, options, doc.length, mode => {
      const oldProfiles = getProfiles() ?? [];
      const snapshot = combineRows(oldProfiles, doc, profileKey, mode);
      const retained = new Set(snapshot.map(profileKey));
      let changed = 0;
      for (const profile of oldProfiles) {
        if (!retained.has(profileKey(profile))) changed += statements.deleteProfile.run(profile.id).changes;
      }
      for (const [ordinal, profile] of snapshot.entries()) {
        changed += statements.putProfile.run(profile.id, ordinal, JSON.stringify(profile)).changes;
      }
      return { changed, snapshot, catalogEntry: null };
    });
  }

  return { db, importOne, get, importProfiles, getProfiles, transaction: transact, close: () => db.close() };
}

module.exports = { openStore, metricFields, hash };
