// SPDX-License-Identifier: AGPL-3.0-only
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const Reader = require("./reader.js");
const Evidence = require("./operations.js");

async function sample() {
  return Reader.create([
    { name: "Notice", text: "Gate\r\nOpening planned at 09:00.\r\nEnd", line: 2 },
    { name: "Log", text: "Portón cerrado a las 09:12.", line: 1 }
  ], "The gate opened at 09:00 [1].");
}

test("search and open exact versions across languages, without retargeting", async () => {
  const b = await sample();
  await Reader.revise(b.sources[0], "New line\nOpening planned at 10:00.");
  const api = await Evidence.open(await Reader.pack(b));
  const hits = api.call("library.search", {query: "PORTÓN"});
  assert.equal(hits[0].source, 2);
  const [old] = api.call("library.search", {query: "09:00"});
  const passage = api.call("passage.open", old.location);
  assert.equal(passage.start, 6);
  assert.equal(passage.context[0], "Gate");
  assert.equal(passage.digest, b.sources[0].versions[0].digest);
  assert.throws(() => api.call("passage.open", {...old.location, line: 0}));
  assert.throws(() => api.call("note.write", {}));
  assert.throws(() => api.call("library.search", {query: " ", path: "/"}));
});

test("distinguish movement, ambiguous repeats and changed wording", async () => {
  for (const [next, expected] of [
    ["New\nGate\nOpening planned at 09:00.", "moved"],
    ["Opening planned at 09:00.\nOther\nOpening planned at 09:00.", "ambiguous"],
    ["Gate\nOpening planned at 10:00.", "no exact match"]
  ]) {
    const b = await sample();
    await Reader.revise(b.sources[0], next);
    const api = await Evidence.open(await Reader.pack(b));
    const report = api.call("correction.trace");
    assert.equal(report[0].match, expected);
    assert.equal(report[0].anchor.version, 0);
    report[1].anchor.line = 99;
    assert.equal(api.call("correction.trace")[1].anchor.line, 1);
    assert.equal(api.call("claim.challenge").accounts.length, 2);
  }
});

test("a review proposal is tied to the whole notebook and never edits it", async () => {
  const b = await sample();
  const before = await Reader.pack(b);
  const api = await Evidence.open(before);
  const draft = api.call("note.propose", {text:"Opening was scheduled [1]."});
  assert.equal(api.review(draft).before, b.note);
  assert.equal(await Reader.pack(b), before);
  assert.throws(() => api.review({...draft, text:"Fiction [3]"}));
  b.note += " Manual edit.";
  const edited = await Evidence.open(await Reader.pack(b));
  assert.throws(() => edited.review(draft), /stale/i);
  b.note = JSON.parse(before).book.note;
  await Reader.revise(b.sources[1], "Corrected log");
  const revised = await Evidence.open(await Reader.pack(b));
  assert.throws(() => revised.review(draft), /stale/i);
});

test("same immutable snapshot through the CLI and MCP with bounded inputs", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pier-"));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const file = path.join(dir, "sample.json");
  const packet = await Reader.pack(await sample());
  fs.writeFileSync(file, packet);
  const run = (args, input) => spawnSync(process.execPath, ["client.cjs",file,...args],
    {cwd:__dirname, input, encoding:"utf8", timeout:5000});
  const cli = run(["correction.trace"]);
  assert.equal(cli.status, 0, cli.stderr);
  const input = [
    {id:1,method:"initialize",params:{protocolVersion:"2025-06-18",capabilities:{},clientInfo:{name:"test",version:"1"}}},
    {method:"notifications/initialized"},
    {id:2,method:"tools/list"},
    {id:3,method:"tools/call",params:{name:"correction.trace",arguments:{}}},
    {id:4,method:"tools/call",params:{name:"file.read",arguments:{}}},
    {id:5,method:"tools/call",params:{name:"library.search",arguments:{query:"gate",path:"other"}}},
    {id:6,method:"tools/call",params:{name:"note.propose",arguments:{text:"Review [1]"}}}
  ].map(x => JSON.stringify({jsonrpc:"2.0",...x})).join("\n")+"\n";
  const response = run(["--mcp"],input);
  assert.equal(response.status,0,response.stderr);
  const [init,list,trace,bad,extra,proposal] = response.stdout.trim().split("\n").map(JSON.parse);
  assert.equal(init.result.protocolVersion,"2025-06-18");
  assert.ok(list.result.tools.every(x=>x.annotations.readOnlyHint));
  assert.deepEqual(JSON.parse(trace.result.content[0].text), JSON.parse(cli.stdout));
  assert.equal(bad.error.code,-32602);
  assert.equal(extra.result.isError,true);
  assert.equal(JSON.parse(proposal.result.content[0].text).base, JSON.parse(packet).sha256);
  assert.equal(fs.readFileSync(file,"utf8"), packet);
  assert.notEqual(run(["--mcp"],"X".repeat(70000)).status,0);
  assert.notEqual(run(["note.apply"]).status,0);
});

test("equivalent times agree while the original spelling survives", async () => {
  const b = await Reader.create([
    {name:"A",text:"9:00",line:1}, {name:"B",text:"09:00",line:1}
  ],"At 9:00.");
  const api = await Evidence.open(await Reader.pack(b));
  const result = api.call("claim.challenge");
  assert.equal(result.accounts[0].anchor.quote, "9:00");
  assert.doesNotMatch(result.warnings.join(" "), /different times|absent/);
  assert.match(api.call("claim.challenge",{claim:"At 10:00."}).warnings.join(" "), /absent/);
});

test("both client entry points refuse a packet BOM and preserve source BOMs",async t=>{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"pier-"));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file = path.join(dir,"book.json");
  const b = await Reader.create([
    {name:"A",text:"\ufeff9:00",line:1},{name:"B",text:"Log",line:1}
  ],"Time [1]");
  const packet = await Reader.pack(b);
  const run = operation => spawnSync(process.execPath,["client.cjs",file,operation],
    {cwd:__dirname,input:"",encoding:"utf8",timeout:5000});
  fs.writeFileSync(file,packet);
  assert.equal(JSON.parse(run("correction.trace").stdout)[0].anchor.quote,"\ufeff9:00");
  fs.writeFileSync(file,"\ufeff"+packet);
  for (const op of ["correction.trace","--mcp"]) assert.equal(run(op).status,2);
});

test("compare clock sets by account, independent of order, padding and repetition", async () => {
  const schedule = "Open 09:00–17:00.";
  for (const [second, different] of [
    [schedule, false], ["17:00, 9:00, 09:00", false], ["Closed.", false],
    ["Open at 09:00.", true], ["At 09:12.", true]
  ]) {
    const b = await Reader.create([schedule, second].map(text => ({name:"Hours",text,line:1})), "At 19:00");
    const api = await Evidence.open(await Reader.pack(b));
    const {warnings} = api.call("claim.challenge");
    assert.equal(warnings.some(w => w.includes("different times")), different, second);
    assert.ok(warnings.some(w => w.includes("absent from both")));
  }
});

test("search reopens a Greek prefix with an original medial sigma", async t => {
  const b = await Reader.create([
    {name:"A",text:"First\nΟΣΑ Καφέ",line:2},{name:"B",text:"Other",line:1}
  ],"");
  const packet = await Reader.pack(b);
  const api = await Evidence.open(packet);
  const args = {query:"ΟΣ"};
  const hits = api.call("library.search",args);
  assert.equal(hits.length,1);
  assert.equal(api.call("passage.open",hits[0].location).quote,"ΟΣΑ Καφέ");
  assert.deepEqual(api.call("library.search",{query:"ος"}),hits);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"pier-"));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const file = path.join(dir,"input.json");
  fs.writeFileSync(file,packet);
  const run = (argv,input) => spawnSync(process.execPath,["client.cjs",file,...argv],
    {cwd:__dirname,input,encoding:"utf8",timeout:5000});
  assert.deepEqual(JSON.parse(run(["library.search",JSON.stringify(args)]).stdout),hits);
  const messages = [
    {id:1,method:"initialize",params:{protocolVersion:"2025-06-18",capabilities:{},clientInfo:{name:"test",version:"1"}}},
    {method:"notifications/initialized"},
    {id:2,method:"tools/call",params:{name:"library.search",arguments:args}}
  ].map(m=>JSON.stringify({jsonrpc:"2.0",...m})).join("\n")+"\n";
  const reply = run(["--mcp"],messages).stdout.trim().split("\n").map(JSON.parse).find(r=>r.id===2);
  assert.deepEqual(JSON.parse(reply.result.content[0].text),hits);
});

test("account times and proposals use the same twelve-hour clock", async () => {
  const source = "9:00am, 12:01 A.M., 12:15pm, 5:30 p.m.";
  const b = await Reader.create([{name:"A",text:source,line:1},
    {name:"B",text:"09:00 00:01 12:15 17:30",line:1}], "9:00AM");
  const api = await Evidence.open(await Reader.pack(b));
  const result = api.call("claim.challenge");
  assert.equal(result.accounts[0].anchor.quote,source);
  assert.deepEqual(result.accounts[0].times,["09:00","00:01","12:15","17:30"]);
  assert.doesNotMatch(result.warnings.join(" "),/different times|absent/);
  for (const claim of ["10:30am", "9:00PM", "10:30 a.m."])
    assert.match(api.call("claim.challenge",{claim}).warnings.join(" "),/absent/);
});
