// SPDX-License-Identifier: AGPL-3.0-only
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const {mkdtempSync,writeFileSync,rmSync} = require("node:fs");
const {tmpdir} = require("node:os");
const {join} = require("node:path");
const Reader = require("./reader.js");
const Exchange = require("./exchange.js");

async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(),"pier-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const save = (name,text) => writeFileSync(join(dir,name),text);
  const run = (...args) => spawnSync("python3",["-B",join(__dirname,"dialogue.py"),...args],
    {cwd:dir, encoding:"utf8"});
  const b = await Reader.create([
    {name:"Notice",text:"Open at nine.",line:1},
    {name:"Restricted log",text:"Private passage.",line:1}
  ], "It opened [1].");
  const packet = await Exchange.select(b,{first:true,note:true});
  save("copy",packet);
  save("other",await Exchange.select(b,{note:true}));
  save("words","El horario [1] no prueba la apertura. <script>evil()</script>");
  const reply = run("reply","copy","words","--by","Reviewer A","--language","es","--position","dispute");
  assert.equal(reply.status,0,reply.stderr);
  save("reply",reply.stdout);
  return {b,run,save,reply:reply.stdout};
}

test("dissent travels back to the exact selection and survives without the editor",async t=>{
  const {b,run,reply,save} = await fixture(t);
  assert.doesNotMatch(reply,/Open at nine|Private passage|It opened/);
  const answer = await Exchange.review(b,reply);
  assert.equal(answer.language,"es");
  assert.equal(answer.position,"dispute");
  assert.equal(b.note,"It opened [1].");
  save("second","The missing log [2] needs review.");
  const second = run("reply","copy","second","--by","B","--language","en","--position","question");
  assert.equal(second.status,0);
  save("response",second.stdout);
  const html = run("read","copy","reply","response");
  assert.equal(html.status,0,html.stderr);
  for (const word of ["Reviewer A","lang=\"es\"","horario","It opened","Withheld","&lt;script&gt;","needs review","href=\"#source-2\""]) {
    assert.ok(html.stdout.includes(word),word);
  }
  assert.doesNotMatch(html.stdout,/<script|Private passage|Restricted log/);
});

test("do not transplant dissent to a different selection, revision or note",async t=>{
  const {b,run,reply,save} = await fixture(t);
  const corrupt = reply.replace("dispute","agree");
  save("corrupt",corrupt);
  for (const args of [["other","reply"],["copy","reply","corrupt"],["copy","reply","reply"]]) {
    const bad = run("read",...args);
    assert.equal(bad.status,2);
    assert.equal(bad.stdout,"");
  }
  await assert.rejects(Exchange.review(b,corrupt));
  b.note = "My new conclusion";
  await assert.rejects(Exchange.review(b,reply));
  b.note = "It opened [1].";
  await Reader.revise(b.sources[0],"Opening postponed.");
  await assert.rejects(Exchange.review(b,reply));
});

test("reply inclusion flags have one order and replies cannot repeat by reordering fields",async t=>{
  const {b,run,reply,save}=await fixture(t);
  const r=JSON.parse(reply).reply;
  async function encode(value) {
    return JSON.stringify({reply:value,sha256:JSON.parse(await Reader.pack(value)).sha256});
  }
  const shuffled=await encode({...r,included:{note:true,second:false,first:true}});
  save("shuffled",shuffled);
  assert.equal(run("read","copy","shuffled").status,2);
  await assert.rejects(Exchange.review(b,shuffled));
  const reordered=await encode(Object.fromEntries(Object.entries(r).reverse()));
  save("again",reordered);
  assert.equal(run("read","copy","again").status,0);
  assert.equal(run("read","copy","reply","again").status,2);
});

test("a reordered selection cannot issue an unusable reply", async t => {
  const {b,run,save,reply} = await fixture(t);
  const selection = await Exchange.select(b,{first:true,note:true});
  const {format,note,sources} = JSON.parse(selection).book;
  const {digest,id,withheld} = sources[1];
  for (const changed of [{note,sources,format},{format,note,sources:[sources[0],{digest,id,withheld}]}]) {
    save("changed",await Reader.pack(changed));
    const issued = run("reply","changed","words","--by","Reader","--language","en","--position","question");
    assert.equal(issued.status,2);
    assert.equal(issued.stdout,"");
  }
  assert.equal((await Exchange.review(b,reply)).position,"dispute");
  assert.equal(await Exchange.select(b,{first:true,note:true}),selection);
});
