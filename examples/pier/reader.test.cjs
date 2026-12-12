// SPDX-License-Identifier: AGPL-3.0-only
const test = require("node:test");
const assert = require("node:assert/strict");
const { create, revise, decide, resolve, status, pack, unpack } = require("./reader.js");

async function sample() {
  return create([
    { name: "notice.md", text: "Å\r\nGate open\r\nGate open\r\nAfter", line: 3 },
    { name: "log.md", text: "Locked", line: 1 }
  ], "Disputed");
}

test("exact occurrence, UTF-8 byte offsets and first/last lines survive export", async () => {
  const book = await sample();
  const loaded = await unpack(await pack(book));
  assert.deepEqual(loaded, book);
  const anchor = resolve(loaded.sources[0]);
  assert.equal(anchor.line, 3);
  assert.equal(anchor.start, 15);
  assert.equal(anchor.end, 24);
  assert.equal(resolve(loaded.sources[1]).quote, "Locked");
});

test("revision never retargets and a decision keeps both passages", async () => {
  const book = await sample();
  const [notice, log] = book.sources;
  const counter = JSON.stringify(log);
  const old = resolve(notice);
  await revise(notice, "Gate open\nMoved\nClosed");
  assert.equal(status(notice), "Broken in latest");
  assert.deepEqual(resolve(notice), old);
  assert.throws(() => decide(notice, 4));
  decide(notice, 3);
  assert.equal(status(notice), "Current");
  assert.equal(resolve(notice).quote, "Closed");
  assert.deepEqual(notice.history[0].anchor, old);
  assert.equal(JSON.stringify(log), counter);
  assert.equal(book.note, "Disputed");
  assert.deepEqual(await unpack(await pack(book)), book);
});

test("keep pinned and distinguish a stale source from a broken quote", async () => {
  const book = await sample();
  const s = book.sources[1];
  await revise(s, "Locked\nMore information");
  assert.equal(status(s), "Version changed");
  decide(s, null);
  assert.equal(status(s), "Kept original");
  assert.equal(resolve(s).quote, "Locked");
  assert.deepEqual(await unpack(await pack(book)), book);
});

test("refuse changed note, forged spans, swapped sources and corrupt original", async () => {
  const book = await sample();
  await assert.rejects(unpack((await pack(book)).replace("Disputed", "False")));
  for (const edit of [
    b => b.sources[0].history[0].anchor.start++,
    b => b.sources[0].history[0].anchor.line = 2,
    b => b.sources[0].versions[0].text = "Different",
    b => b.sources.reverse(),
    b => b.sources[0].history = [],
    b => b.sources[1].history[0].anchor.quote = "Open",
  ]) {
    const corrupt = structuredClone(book);
    edit(corrupt);
    await assert.rejects(async () => unpack(await pack(corrupt)));
  }
});

test("deduplicate identical revisions and refuse blank sources", async () => {
  const [s] = (await sample()).sources;
  await revise(s, s.versions[0].text);
  assert.equal(s.versions.length, 1);
  await assert.rejects(revise(s, "  "));
  assert.equal(s.versions.length, 1);
});

test("decisions require real UTC instants before changing history", async () => {
  const b = await sample();
  const before = await pack(b);
  for (const at of ["yesterday", "2026-02-29T00:00:00.000Z", "0000-01-01T00:00:00.000Z", null]) {
    assert.throws(() => decide(b.sources[0], 1, at));
    assert.equal(await pack(b), before);
  }
  decide(b.sources[0], 1, "2024-02-29T00:00:00.000Z");
  assert.deepEqual(await unpack(await pack(b)), b);
});

test("source names must round-trip through UTF-8", async () => {
  const input = name => create([{name, text:"A", line:1}, {name:"B", text:"B", line:1}], "");
  await assert.rejects(input("broken\ud800"));
  const book = await input("𐐀");
  assert.deepEqual(await unpack(await pack(book)), book);
});
