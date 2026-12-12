// SPDX-License-Identifier: AGPL-3.0-only
const {test} = require("node:test");
const assert = require("node:assert/strict");
const R = require("./reader.js");

const make = text => R.create([{name:"Notice",text,line:1},{name:"Log",text,line:1}],"Before");

test("export hashes exactly the bytes captured before the first await", async () => {
  const book = await make("Gate");
  const pending = R.pack(book);
  book.note = "Later";
  assert.equal((await R.unpack(await pending)).note, "Before");
});

test("a full unterminated source resolves without a prefix search", async () => {
  const text = "𐐀".repeat(8192);
  const b = await make(text);
  assert.equal(R.resolve(b.sources[0]).end, 32768);
  await R.unpack(await R.pack(b));
});

test("reject overflow before changing an edition, decision or note", async () => {
  const long = "x" + "\v".repeat(32000);
  const b = await make(long);
  for (let n=1;n<5;n++) for (const source of b.sources) {
    await R.revise(source, n+long);
    R.decide(source,1);
  }
  await R.revise(b.sources[0], "5"+long);
  const before = await R.pack(b);
  await assert.rejects(R.revise(b.sources[1],"5"+long), /4 MiB/);
  assert.throws(()=>R.decide(b.sources[0],1), /4 MiB/);
  assert.equal(await R.pack(b),before);
  const reopened = await R.unpack(before);
  const padding = Math.floor((R.maxPacket - Buffer.byteLength(before) - 5000)/6);
  await R.revise(reopened.sources[1],"z"+"\v".repeat(padding));
  const saved = await R.pack(reopened);
  assert.throws(()=>R.setNote(reopened,"\v".repeat(8000)), /4 MiB/);
  assert.equal(await R.pack(reopened),saved);
  assert.equal((await R.unpack(saved)).note,"Before");
});
