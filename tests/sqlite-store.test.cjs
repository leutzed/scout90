"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { openStore, hash } = require("../scripts/sqlite-store.cjs");
const { searchSourceFields } = require("../scout90-search-data.js");

const entry = { competition: "Liga", season: "2026", path: "dados/liga-2026/consolidado.json", country: "br" };
const second = { ...entry, season: "2025", path: "dados/liga-2025/consolidado.json" };
const source = { file: "fixture.json" };
const options = (cutoff, mode = "full") => ({ source, cutoff, mode });
const row = (id, team, fields = {}) => ({
  player: { id, name: `Jogador ${id}`, profile: { marketValue: null } },
  team: { id: team, name: `Clube ${team}` },
  ...fields
});
const record = (results, metadata = {}, edition = entry) => ({
  format: "scout90-competition", version: 1, competition: edition.competition, season: edition.season,
  results, sourceParts: 2, ...metadata
});

test("snapshot integrity, unique editions and numeric search fields", t => {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const firstRow = row(1, 9, { minutesPlayed: 90, goals: 0, expectedGoals: null, assists: "4", other: [1, null] });
  const doc = record([row(1, 8), firstRow, row(2, 7)], { extra: { unknown: true } });
  const first = store.importOne(doc, entry, options("2026-01-10"));
  assert.equal(first.changed, 3);
  assert.equal(first.hash, hash(doc));
  assert.equal(JSON.stringify(store.get(entry.path)), JSON.stringify(doc));
  const other = record([row(1, 8, { goals: 17 })], {}, second);
  store.importOne(other, second, options("2026-01-10"));
  assert.deepEqual(store.get(second.path), other);
  assert.deepEqual(store.get(entry.path), doc);
  assert.equal(store.get("absent"), null);
  const columns = store.db.prepare("PRAGMA table_xinfo(player_stat)").all();
  for (const field of searchSourceFields) assert.equal(columns.find(column => column.name === field).type, "REAL");
  const stats = store.db.prepare("SELECT goals, expectedGoals, assists, minutesPlayed FROM player_stat WHERE team_id=9").get();
  assert.deepEqual({ ...stats }, { goals: 0, expectedGoals: null, assists: null, minutesPlayed: 90 });
  assert.equal(store.db.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
});

test("incremental preserves missing rows, later full snapshot removes them, and revisions remain immutable", t => {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const previous = record([row(1, 8), row(1, 9), row(2, 7)], { extra: { old: true } });
  const initial = store.importOne(previous, entry, options("2026-01-10"));
  const update = record([row(1, 9, { goals: 3 }), row(3, 10)], { sourceParts: 1 });
  const next = store.importOne(update, entry, options("2026-01-11", "incremental"));
  const merged = { ...previous, ...update, results: [previous.results[0], update.results[0], previous.results[2], update.results[1]] };
  assert.deepEqual(store.get(entry.path), merged);
  assert.equal(next.hash, hash(merged));
  const repeat = store.importOne(update, entry, options("2026-01-11T00:00:00Z", "incremental"));
  assert.equal(repeat.idempotent, true);
  assert.equal(repeat.changed, 0);
  assert.equal(repeat.revision, next.revision);
  assert.throws(() => store.importOne(previous, entry, options("2026-01-11", "incremental")), /Conflito/);
  assert.throws(() => store.importOne(update, entry, options("2026-01-10")), /anterior/);
  assert.deepEqual(store.get(entry.path), merged);
  const final = record([update.results[1], update.results[0]]);
  store.importOne(final, entry, options("2026-01-12"));
  assert.deepEqual(store.get(entry.path), final);
  const revisions = store.db.prepare("SELECT * FROM revision WHERE path=? ORDER BY cutoff").all(entry.path);
  assert.equal(revisions.length, 3);
  assert.equal(revisions[0].id, initial.revision);
  assert.deepEqual(JSON.parse(revisions[0].snapshot), previous);
  assert.deepEqual(JSON.parse(revisions[1].snapshot), merged);
  assert.deepEqual(JSON.parse(revisions[1].source), source);
  assert.deepEqual(JSON.parse(revisions[1].catalog_entry), entry);
});

test("invalid updates leave existing edition and history intact", t => {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const doc = record([row(1, 9)]);
  store.importOne(doc, entry, options("2026-01-10"));
  assert.throws(() => store.importOne(record([row(1, 9), row(1, 9)]), entry, options("2026-01-11")), /duplicado/);
  assert.throws(() => store.importOne(record([row(0, 9)]), entry, options("2026-01-11")), /jogador ou clube válido/);
  assert.throws(() => store.importOne(doc, { ...entry, path: "dados/alt/consolidado.json" }, options("2026-01-11")), /outro caminho/);
  assert.throws(() => store.importOne(doc, { ...entry, path: "../unsafe.json" }, options("2026-01-11")), /caminho inválido/);
  assert.throws(() => store.importOne(doc, entry, options("2026-02-30")), /inválida/);
  assert.throws(() => store.importOne(record([]), entry, options("2026-01-11")), /inválidos/);
  assert.deepEqual(store.get(entry.path), doc);
  assert.equal(store.db.prepare("SELECT count(*) AS n FROM revision").get().n, 1);
});

test("profiles are independent, ordered, versioned, and persisted through closing and reopening", t => {
  const dir = mkdtempSync(join(tmpdir(), "scout90-store-test-"));
  const file = join(dir, "fixture.sqlite");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  let store = openStore(file);
  try {
    assert.equal(store.getProfiles(), null);
    const first = [{ id: 3, name: "B", marketValue: null }, { id: 1, name: "A", marketValue: { value: 0 } }];
    store.importProfiles(first, options("2026-01-10"));
    assert.deepEqual(store.getProfiles(), first);
    const update = [{ id: 1, name: "A", marketValue: { value: 10 } }];
    store.importProfiles(update, options("2026-01-11", "incremental"));
    assert.throws(() => store.importProfiles(first, options("2026-01-11")), /Conflito/);
    store.importOne(record([row(1, 9)]), entry, options("2026-01-10"));
    store.close();
    store = openStore(file);
    assert.deepEqual(store.getProfiles(), [first[0], update[0]]);
    assert.deepEqual(store.get(entry.path), record([row(1, 9)]));
    assert.throws(() => store.importProfiles([], options("2026-01-12")), /inválido/);
    store.importProfiles(update, options("2026-01-12"));
    assert.deepEqual(store.getProfiles(), update);
    assert.equal(store.db.prepare("SELECT count(*) AS n FROM revision WHERE path='jogadores/perfis.json'").get().n, 3);
  } finally {
    store.close();
  }
});

test("content hash is deterministic for differently ordered object properties", () => {
  assert.equal(hash({ b: 0, a: [null, { z: 1, c: true }] }), hash({ a: [null, { c: true, z: 1 }], b: 0 }));
  assert.notEqual(hash([1, 2]), hash([2, 1]));
  assert.notEqual(hash(null), hash(0));
});

test("an outer transaction can roll back a batch of editions and profiles", t => {
  const store = openStore(":memory:");
  t.after(() => store.close());
  assert.throws(() => store.transaction(() => {
    store.importOne(record([row(1, 9)]), entry, options("2026-01-10"));
    store.importProfiles([{ id: 1, name: "A" }], options("2026-01-10"));
    store.importOne(record([]), second, options("2026-01-10"));
  }), /inválidos/);
  assert.equal(store.get(entry.path), null);
  assert.equal(store.getProfiles(), null);
  assert.equal(store.db.prepare("SELECT count(*) AS n FROM revision").get().n, 0);
});
