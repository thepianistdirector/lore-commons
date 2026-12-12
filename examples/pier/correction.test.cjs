// SPDX-License-Identifier: AGPL-3.0-only
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, writeFileSync, readFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { spawnSync } = require("node:child_process");
const { create, revise, decide, pack } = require("./reader.js");
const { select } = require("./exchange.js");

async function example(t) {
  const dir = mkdtempSync(join(tmpdir(), "pier-"));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const run = (...args) => spawnSync("python3", ["-B", join(__dirname,"correction.py"), ...args],
    {cwd:dir, encoding:"utf8"});
  const save = (name, data) => writeFileSync(join(dir, name), data);
  const files = [
    {name:"Restricted", line:3, text:"灯\r\n09:00\r\n09:00"},
    {name:"Log", line:1, text:"Still locked at 09:12"}
  ];
  const b = await create(files, "Disputed [1] [2]");
  save("before", await pack(b));
  save("limited", await select(b));
  save("translated", await pack(await create(files.toReversed(), "Sigue en duda [2] [1]")));
  save("other", await pack(await create([{...files[0], line:2}, files[1]], "")));
  await revise(b.sources[0], "灯\n09:30");
  save("broken", await pack(b));
  decide(b.sources[0], 2);
  save("after", await pack(b));
  const issue = run("issue", "before", "after", "--source", "1");
  assert.equal(issue.status, 0, issue.stderr);
  save("notice", issue.stdout);
  return {run, dir, b, save, notice:issue.stdout};
}

test("a correction follows an exact span across translations and exposes no prose", async t => {
  const {run, dir, notice} = await example(t);
  const before = readFileSync(join(dir, "translated"),"utf8");
  const trace = run("trace", "notice", "translated", "other", "limited", "after", "broken");
  assert.equal(trace.status, 0, trace.stderr);
  assert.doesNotMatch(notice + trace.stdout, /09:|Restricted|灯|Disputed|Sigue|translated/);
  assert.deepEqual(JSON.parse(trace.stdout).map(row => row.citations), [
    ["unrelated","review"], ["same edition","unrelated"], ["withheld match","unrelated"],
    ["replacement cited","unrelated"], ["review","unrelated"]
  ]);
  assert.equal(readFileSync(join(dir, "translated"), "utf8"), before);
});

test("no notice for unchanged pins, missing history or withheld material, no partial trace", async t => {
  const {run, notice, save, b} = await example(t);
  b.sources[0].history[0].at = "2000-01-01T00:00:00.000Z";
  save("rewritten", await pack(b));
  save("changed", notice.replace('"start":12', '"start":13'));
  for (const args of [
    ["issue","before","after","--source","2"], ["issue","after","before","--source","1"],
    ["issue","limited","after","--source","1"], ["issue","before","broken","--source","1"],
    ["issue","before","rewritten","--source","1"], ["trace","changed","before"],
    ["trace","notice","before","notice"]
  ]) {
    const result = run(...args);
    assert.equal(result.status, 2, String(args));
    assert.equal(result.stdout, "");
    assert.doesNotMatch(result.stderr, /Traceback|09:|Restricted/);
  }
});

test("a move within one edition distinguishes both spans and refuses negative zero",async t=>{
  const {run,save}=await example(t);
  const b=await create([{name:"A",text:"A\nA\nB",line:1},{name:"B",text:"Log",line:1}],"");
  save("one",await pack(b));
  decide(b.sources[0],2);
  save("two",await pack(b));
  decide(b.sources[0],3);
  save("three",await pack(b));
  const issued=run("issue","one","two","--source","1");
  assert.equal(issued.status,0);
  save("move",issued.stdout);
  const rows=JSON.parse(run("trace","move","one","two","three").stdout);
  assert.deepEqual(rows.map(r=>r.citations[0]),["review","replacement cited","same edition"]);
  save("negative",issued.stdout.replace('"start":0','"start":-0'));
  assert.equal(run("trace","negative","one").status,2);
});
