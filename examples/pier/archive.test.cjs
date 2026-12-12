// SPDX-License-Identifier: AGPL-3.0-only
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { create, revise, decide, pack } = require("./reader.js");

const run = (input, ...args) => spawnSync("python3", ["archive.py", "-", ...args], {
  cwd: __dirname, encoding: "utf8", input, maxBuffer: 8 * 1024 * 1024,
});

async function fixture() {
  const book = await create([
    { name: "Δ Notice", line: 3, text: "地図\r\n09:00\r\n09:00" },
    { name: "<img>", line: 1, text: "Locked at 09:12" },
  ], "Disputed [1] [2] <script>alert(1)</script>");
  await revise(book.sources[0], "09:30\nΔ");
  return book;
}

test("independent reader reports the same anchors before and after repair", async () => {
  const b = await fixture();
  const before = run(await pack(b));
  assert.equal(before.status, 0, before.stderr);
  const [first, other] = JSON.parse(before.stdout).citations;
  assert.equal(first.status, "Broken in latest");
  assert.equal(first.anchor.start, 15);
  decide(b.sources[0], 1);
  const after = JSON.parse(run(await pack(b)).stdout);
  assert.equal(after.citations[0].status, "Current");
  assert.deepEqual(after.citations[1], other);
  const html = run(await pack(b), "--html").stdout;
  for (const s of ['href="#source-1"', "<mark>09:30</mark>", "09:12", "09:00", "地図", "15, 20", "&lt;script&gt;"]) {
    assert.ok(html.includes(s), s);
  }
  assert.doesNotMatch(html, /<script|<img/i);
});

test("keep decisions survive and rehashed forgeries fail before rendering", async () => {
  const b = await fixture();
  decide(b.sources[0], null);
  assert.equal(JSON.parse(run(await pack(b)).stdout).citations[0].status, "Kept original");
  for (const change of [
    s => s.history[0].anchor.start++,
    s => s.history[1].anchor.line = 2,
    s => s.history[1].reviewed = 7,
    s => s.history[0].anchor.line = true,
    s => s.versions[0].text += "x",
    s => s.history[0].at = "yesterday",
    s => s.history[1].anchor = { ...s.history[1].anchor, source: 2 },
  ]) {
    const corrupt = structuredClone(b);
    change(corrupt.sources[0]);
    const result = run(await pack(corrupt), "--html");
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /Traceback|09:00/);
  }
});

test("reject malformed input without echoing evidence", async () => {
  const good = await pack(await fixture());
  for (const input of ["{", good.replace("09:12", "09:11"), '{"sha256":"x",' + good.slice(1)]) {
    const failure = run(input);
    assert.equal(failure.status, 2);
    assert.equal(failure.stdout, "");
    assert.match(failure.stderr, /refused/);
  }
});

test("an escaped literal reference stays text beside a real citation", async () => {
  const b = await fixture();
  b.note = "See appendix \\[2] and cite [1].";
  const html = run(await pack(b), "--html").stdout;
  const note = html.match(/<article>(.*?)<\/article>/s)[1];
  assert.match(note, /appendix \[2\]/);
  assert.doesNotMatch(note, /#source-2/);
  assert.match(note, /#source-1/);
});

test("exchange preserves nonblank controls and refuses signed positions or reordered keys", async () => {
  const make = text => create([{name:"A",text,line:1},{name:"B",text:"B",line:1}], "");
  const b = await make("A");
  const signed = (await pack(b)).replace('"start":0', '"start":-0');
  assert.equal(run(signed).status, 2);
  const {text,digest} = b.sources[0].versions[0];
  b.sources[0].versions[0] = {digest,text};
  assert.equal(run(await pack(b)).status, 2);
  assert.equal(run(await pack(await make("\u0085"))).status, 0);
});
