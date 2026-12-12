// SPDX-License-Identifier: AGPL-3.0-only
const {test} = require("node:test");
const assert = require("node:assert/strict");
const Reader = require("./reader.js");
const Evidence = require("./operations.js");
const Assistant = require("./assistant.js");

async function prepare() {
  const book = await Reader.create([
    {name:"Secret name", text:"Hidden line\nThe gate opens at 09:00.", line:2},
    {name:"Log", text:"Gate locked at 09:12.\nOther material.", line:1}
  ], "It opened on time [1].");
  await Reader.revise(book.sources[0],"Another version.");
  return {api:await Evidence.open(await Reader.pack(book)), book};
}

test("local extractive draft includes both exact passages and leaves the note alone", async () => {
  const {api,book} = await prepare();
  const proposal = api.call("note.excerpt");
  const review = api.review(proposal);
  assert.equal(review.before, book.note);
  for (const s of book.sources) assert.ok(review.after.includes(Reader.resolve(s).quote));
  assert.doesNotMatch(review.after, /Another version|Hidden line/);
  assert.match(review.after, /\[1\].*\[2\]/s);
  assert.equal(review.accounts[0].status,"Broken in latest");
});

test("decline downloads, aborted requests and missing providers without fallback", async () => {
  const {api} = await prepare();
  let calls = 0;
  for (const status of ["unavailable","downloadable","downloading","available"]) {
    const provider = {availability:async()=>status, create:async()=>calls++};
    const control = new AbortController();
    if (status === "available") control.abort();
    await assert.rejects(Assistant.suggest(api,provider,control.signal));
  }
  await assert.rejects(Assistant.suggest(api,undefined,new AbortController().signal));
  assert.equal(calls,0);
});

test("constrain model input, reject missing accounts and made-up times, always dispose", async () => {
  const {api, book} = await prepare();
  let destroyed = 0;
  for (const text of ["Maybe [1].","At 08:30 [1] [2].","See [3] [1] [2].","Schedule [1] differs from observation [2]."]) {
    let input;
    const provider = {availability: async()=>"available", create: async()=>({
      prompt: async data => {input = data; return text;}, destroy:()=>destroyed++
    })};
    const draft = Assistant.suggest(api,provider,new AbortController().signal);
    if (text.startsWith("Schedule")) {
      const proposal = await draft;
      assert.equal(api.review(proposal).after, text);
      book.note = "Edited by hand.";
      const fresh = await Evidence.open(await Reader.pack(book));
      assert.throws(()=>fresh.review(proposal), /stale/);
    } else await assert.rejects(draft);
    assert.match(input,/It opened on time/);
    assert.match(input,/09:00.*09:12/s);
    assert.doesNotMatch(input,/Hidden line|Secret name|Another version|Other material/);
  }
  assert.equal(destroyed,4);
});

test("excerpt references remain literal when opened without scripts", async () => {
  const b=await Reader.create([
    {name:"A",line:1,text:"See appendix [2] and [33]."},
    {name:"B",line:1,text:"Still locked."}
  ],"");
  const api=await Evidence.open(await Reader.pack(b));
  Reader.setNote(b,api.call("note.excerpt").text);
  const html=require("node:child_process").execFileSync("python3",["archive.py","-","--html"],
    {cwd:__dirname,input:await Reader.pack(b),encoding:"utf8"});
  const note=html.match(/<article>(.*?)<\/article>/s)[1];
  assert.match(note,/appendix \[2\] and \[33\]/);
  assert.deepEqual([...note.matchAll(/href="#source-(\d)"/g)].map(m=>m[1]),["1","2"]);
});

test("the same language options and equivalent times reach draft review", async () => {
  const {api}=await prepare();
  let options;
  const provider={availability: async opts=>{options=opts;return "available";},
    create:async opts=>({prompt:async()=>{
      assert.ok(options);
      assert.deepEqual(opts.expectedOutputs,options.expectedOutputs);
      return "Scheduled at 9:00 [1], locked at 9:12 [2].";
    }, destroy:()=>{}})};
  const result=await Assistant.suggest(api,provider,new AbortController().signal);
  assert.match(result.text,/9:00/);
});

test("a literal reference cannot stand in for a model citation", async () => {
  const {api} = await prepare();
  for (const [text, valid] of [
    ["Schedule \\[1], observation \\[2].", false],
    ["Schedule [1], observation \\[2].", false],
    ["Schedule \\[1], observation [2].", false],
    ["Literal \\[1], schedule [1], observation [2].", true]
  ]) {
    const provider = {availability:async() => "available", create:async() => ({
      prompt:async() => text, destroy() {}
    })};
    const result = Assistant.suggest(api,provider,new AbortController().signal);
    if (valid) assert.equal((await result).text, text);
    else await assert.rejects(result, /Missing citation/);
  }
});

test("model times must match the evidence including attached meridiems", async () => {
  const {api} = await prepare();
  for (const [time,ok] of [["10:30am",false],["9:00pm",false],["25:90",false],
                           ["9:00am",true],["09:12 A.M.",true],["09:12",true]]) {
    const text = "Opened at "+time+" [1], according to [2].";
    const provider = {availability:async()=>"available",create:async()=>({
      prompt:async()=>text, destroy() {}
    })};
    const draft = Assistant.suggest(api,provider,new AbortController().signal);
    if (ok) assert.equal((await draft).text,text);
    else await assert.rejects(draft,/Unrecognized time/);
  }
});
