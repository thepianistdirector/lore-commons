// SPDX-License-Identifier: AGPL-3.0-only
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const {create, pack, unpack, revise, decide, status, resolve} = require("./reader.js");

async function example() {
  return create([
    {name:"Aviso",text:"🪶: \"quoted\"\r\nCafe\u0301\r\nCafe\u0301",line:3},
    {name:"証言",text:"まだ閉まっている。",line:1}
  ], 'Line: \\" [1]. Check [2].');
}

async function compare(input,valid) {
  const read = spawnSync("python3",["-B","archive.py","-"], {cwd:__dirname, encoding:"utf8",input});
  const book = await unpack(input).catch(()=>null);
  assert.deepEqual({editor:!!book,python:read.status===0},{editor:valid,python:valid});
  if (!valid) {
    assert.equal(read.status,2);
    assert.equal(read.stdout,"");
    return;
  }
  assert.deepEqual(JSON.parse(read.stdout).citations,
    book.sources.map(s => ({status:status(s),anchor:resolve(s)})));
}

test("both readers refuse ambiguous keys, including escaped nested duplicates",async()=>{
  const data = await pack(await example());
  for (const bad of [
    '{"sha256":"duplicate",'+data.slice(1),
    data.replace('"quote":','"qu\\u006fte":"different","quote":'),
    '{"extra":true,'+data.slice(1),
    data.replace('"line":3','"line":3.0')
  ]) await compare(bad,false);
});

test("neither reader silently drops fields or accepts impossible decision dates",async()=>{
  for (const edit of [
    b=>b.extra="untracked",
    b=>b.sources[0].history[0].at="0000-01-01T00:00:00.000Z",
    b=>b.sources[1].history[0].at="2025-02-29T00:00:00.000Z",
    b=>b.sources[0].name="\ud800",
    b=>b.note="\udc00"
  ]) {
    const b=await example();
    edit(b);
    await compare(await pack(b),false);
  }
});

test("cross-read Unicode whitespace, repeated quotes and the full repair sequence",async()=>{
  const b=await example();
  await compare(JSON.stringify(JSON.parse(await pack(b)),null,2),true);
  const s=b.sources[0];
  await revise(s,"\u0085\nCafe\u0301");
  await compare(await pack(b),true);
  decide(s,null);
  await compare(await pack(b),true);
  decide(s,1);
  await compare(await pack(b),true);
  const bytes = await pack(b);
  await compare(bytes.replace("Cafe","Café"),false);
});
