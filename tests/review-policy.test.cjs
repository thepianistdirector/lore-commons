// SPDX-License-Identifier: AGPL-3.0-only
// Exercise the checked-in policy reader offline. No API calls or posted reviews.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {join} = require("node:path");
const read = file => fs.readFileSync(join(__dirname, "..", file), "utf8");
const policy = JSON.parse(read(".github/review-models.json"));
const script = read(".github/workflows/review-bound.yml").split("          script: |\n")[1];
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
const evaluate = new AsyncFunction("require","github","context","core",script);
const current = "gpt-6.3-astra", old = "gpt-6.2-astra";
const base = "a".repeat(40), head = "b".repeat(40);
const other = ["claude-opus-5-5","gemini-4-neon"];
async function check(author, reviewers, overrides={}, allow=policy) {
  const results=[];
  const comments=reviewers.map(reviewer_model=>({
    user:{login:"owner"},
    body:"<!-- review-bound v1 -->\n```json\n"+JSON.stringify({
      head_sha:head,base_sha:base,round:1,author_model:author,reviewer_model,verdict:"APPROVE",...overrides
    })+"\n```"
  }));
  const github={rest:{
    pulls:{get:async()=>({data:{head:{sha:head},base:{sha:base},body:"Built-by: "+author}})},
    repos:{compareCommitsWithBasehead:async()=>({data:{merge_base_commit:{sha:base}}}),
      createCommitStatus:async status=>results.push(status)},
    issues:{listComments:null}
  },paginate:async()=>comments};
  const context={eventName:"pull_request_target",repo:{owner:"owner",repo:"fixture"},
    payload:{pull_request:{number:1}}};
  await evaluate(name=>{
    assert.equal(name,"fs");
    return {readFileSync:file=>{
      assert.equal(file,".github/review-models.json");
      return JSON.stringify(allow);
    }};
  },github,context,{setFailed:()=>{}});
  assert.equal(results.length,1);
  assert.equal(results[0].sha,head);
  return results[0].state;
}

test("current work requires the exact OpenAI identifier and independent families",async()=>{
  assert.equal(policy.models[current],"openai");
  assert.equal(await check(current,other),"success");
  for(const invalid of [old,"gpt-6","gpt-6.3","gpt-6.3-astra-high"])
    assert.equal(await check(invalid,other),"failure");
  assert.equal(await check(current,[current,other[0]]),"failure");
  assert.equal(await check(current,["gemini-4-neon","gemini-4-neon-high"]),"failure");
  assert.equal(await check(other[0],[current,other[1]]),"success");
  assert.equal(await check(other[0],[old,other[1]]),"failure");
});

test("a model migration cannot transplant an earlier approval",async()=>{
  for(const invalid of [{author_model:old},{head_sha:base},{base_sha:head},{verdict:"CHANGES"}])
    assert.equal(await check(current,other,invalid),"failure");
  const historical={models:{...policy.models,[old]:"openai"}};
  delete historical.models[current];
  assert.equal(await check(old,other,{},historical),"success");
  assert.equal(await check(current,other,{},historical),"failure");
});
