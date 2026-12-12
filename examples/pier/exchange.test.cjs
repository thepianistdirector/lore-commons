// SPDX-License-Identifier: AGPL-3.0-only
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const Reader = require("./reader.js");
const {select} = require("./exchange.js");

const run = (input, ...args) => spawnSync("python3", ["archive.py", "-", ...args],
  {cwd:__dirname, input, encoding:"utf8"});

async function sample() {
  const b = await Reader.create([
    {name:"../outside", text:"Notice\r\n新 09:00", line:2},
    {name:"private-name", text:"private-original", line:1}
  ], "private-note");
  await Reader.revise(b.sources[1], "private-revision");
  Reader.decide(b.sources[1], 1);
  return b;
}

test("selection is opt-in and withheld history leaves no quotes or names", async () => {
  const b = await sample();
  const before = await Reader.pack(b);
  const none = await select(b, {});
  assert.doesNotMatch(none, /private-|Notice|outside/);
  const out = await select(b, {first:true});
  assert.doesNotMatch(out, /private-/);
  assert.ok(out.includes("09:00"));
  const report = JSON.parse(run(out).stdout);
  assert.equal(report.citations[1].status,"Withheld");
  assert.equal(report.citations[1].digest, b.sources[1].versions[1].digest);
  assert.equal(await Reader.pack(b),before);
  await assert.rejects(select(b,{second:"false"}));
  await assert.rejects(Reader.unpack(out));
  const html = run(out,"--html").stdout;
  assert.match(html,/Withheld/);
  assert.doesNotMatch(html,/private-/);
});

test("extract safe fixed paths, omit restricted files and refuse overwrites", async t => {
  const base = fs.mkdtempSync(path.join(require("node:os").tmpdir(),"exchange-"));
  t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
  const dir = path.join(base,"review");
  const out = await select(await sample(),{first:true,note:true});
  const result = run(out,"--extract",dir);
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(fs.readdirSync(dir).sort(),["archive.json","note.md","reading.html","source-1-v1.txt"]);
  assert.equal(fs.readFileSync(path.join(dir,"source-1-v1.txt"),"utf8"),"Notice\r\n新 09:00");
  assert.equal(fs.readFileSync(path.join(dir,"note.md"),"utf8"),"private-note");
  assert.equal(fs.existsSync(path.join(base,"outside")),false);
  assert.notEqual(run(out,"--extract",dir).status,0);
  const invalid = JSON.parse(out).book;
  invalid.sources[1].name = "private-name";
  const second = path.join(base,"invalid");
  assert.equal(run(await Reader.pack(invalid),"--extract",second).status,2);
  assert.ok(!fs.existsSync(second));
});

test("only explicit own permissions disclose text or any earlier digest", async () => {
  const b = await sample();
  const flags = Object.create({first:true, second:true, note:true});
  const none = await select(b, flags);
  assert.equal(none, await select(b, {}));
  assert.ok(!none.includes(b.sources[1].versions[0].digest));
  assert.ok(none.includes(b.sources[1].versions[1].digest));
  assert.doesNotMatch(none,/private-|Notice/);
});

test("a small selection from a legacy oversized book can still travel",async()=>{
  const text = "a" + "\v".repeat(32000);
  const b = structuredClone(await Reader.create([
    {name:"A",text,line:1},{name:"B",text,line:1}
  ],"Only the note"));
  for (let i=1;i<=5;i++) for (const source of b.sources) {
    await Reader.revise(source,String(i)+text);
    Reader.decide(source,1);
  }
  await assert.rejects(Reader.pack(b), /4 MiB/);
  const data = await select(b,{note:true});
  assert.ok(data.length < 1024);
  assert.equal(JSON.parse(data).book.note,b.note);
  assert.equal(run(data).status,0);
});

test("only the writer's selection and withheld record order can bind a reply", async () => {
  const b = await sample();
  const valid = await select(b,{first:true});
  const {format,note,sources} = JSON.parse(valid).book;
  const {id,withheld,digest} = sources[1];
  assert.equal(run(valid).status,0);
  for (const changed of [
    {sources,format,note},
    {format,note,sources:[sources[0],{digest,id,withheld}]}
  ]) {
    const result = run(await Reader.pack(changed));
    assert.equal(result.status,2);
    assert.equal(result.stdout,"");
  }
});
