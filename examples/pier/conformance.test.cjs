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

test("all packet readers refuse an envelope BOM and reordered edition keys",async t=>{
  const fs = require("node:fs");
  const path = require("node:path");
  const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"readers-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const b=await create([{name:"A",text:"\x1f\nGate",line:1},{name:"B",text:"Log",line:1}],"");
  const good=await pack(b);
  const s=b.sources[0];
  const {text,digest}=s.versions[0];
  s.versions[0]={digest,text};
  for (const [packet,valid] of [[good,true],["\ufeff"+good,false],[await pack(b),false]]) {
    await compare(packet,valid);
    const file=path.join(dir,"input.json");
    fs.writeFileSync(file,packet);
    for(const op of ["correction.trace","--mcp"]) {
      const child=spawnSync(process.execPath,["client.cjs",file,op],
        {cwd:__dirname,input:"",timeout:5000});
      assert.equal(child.status,valid ? 0 : 2);
    }
  }
});

test("the archive refuses selections whose replies the editor cannot reopen", async () => {
  const exchange = require("./exchange.js");
  const b = await example();
  const included = {first:true,second:false,note:true};
  const packet = await exchange.select(b,included);
  const {format,note,sources} = JSON.parse(packet).book;
  const {id,withheld,digest} = sources[1];
  for (const [selection,valid] of [[{format,note,sources},true],
    [{sources,note,format},false],[{format,note,sources:[sources[0],{digest,id,withheld}]},false]]) {
    const input = await pack(selection);
    const base = JSON.parse(input).sha256;
    const reply = {format:"pier-reply/1",base,included,by:"Reader",
      language:"en",position:"question",text:"Please check the second account."};
    const sha256 = JSON.parse(await pack(reply)).sha256;
    const returned = await exchange.review(b,JSON.stringify({reply,sha256})).catch(()=>null);
    const read = spawnSync("python3",["-B","archive.py","-"],{cwd:__dirname,input});
    assert.equal(!!returned,valid);
    assert.equal(read.status,valid ? 0 : 2);
  }
});
