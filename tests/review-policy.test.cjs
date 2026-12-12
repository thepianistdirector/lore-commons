// SPDX-License-Identifier: AGPL-3.0-only
// Offline contract tests. These fixtures are never posted to GitHub.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = file => fs.readFileSync(path.join(__dirname,"..",file),"utf8");
const workflow = read(".github/workflows/review-bound.yml");
const {models} = JSON.parse(read(".github/review-models.json"));
const head = "a".repeat(40), base = "b".repeat(40), tip = "c".repeat(40);
const previous = "d".repeat(40), deployed = "e".repeat(40);
const author = "gpt-6.3-astra", old = "gpt-6.2-astra";
const opus = "claude-opus-5-5", gemini = "gemini-4-neon";
const owner = {login:"owner",id:42,type:"User"};
const marker = "<!-- review-bound v2 -->";
const comment = (body,user=owner) => ({user,body});
const record = data => comment(marker+"\n" + JSON.stringify(data));
function review(model, verdict="APPROVE", findings=[]) {
  return {reviewer_model:model, reviewer_effort:"high", verdict, findings};
}
function receipt() {
  return {pr:7,head_sha:head,base_sha:base,author_model:author,author_effort:"high",
    evidence_id:"0123456789abcdef",route:"APPROVE",round:2,reviews:[review(opus),review(gemini)]};
}
function fixed() {
  const rounds = [1,2,3].map(round=>({
    round, head_sha:round===1 ? "f".repeat(40) : previous, base_sha:base,
    author_model:author,author_effort:"high",
    reviews:[review(opus, "CHANGES",["A"]),review(author,"FINDINGS",["B"])]
  }));
  return {...receipt(),route:"BUILDER_FIXED",round:3,rounds,
    correction:{findings:["A","B"],change:"Validate both inputs",command:"node --test",
      before:{sha:previous,result:"FAIL",output:"Two checks failed"},
      after:{sha:head,result:"PASS",output:"Two checks passed"}}};
}

function driver(comments,options={}) {
  const calls=[], pr={number:7,state:"open",base:{sha:tip},head:{sha:head},
    body:"Built-by: gpt-6.3-astra\nAPPROVE", ...options.pr};
  const context={repo:{owner:"owner",repo:"lore-commons"},runId:123,sha:deployed,
    eventName:"issue_comment",payload:{repository:{owner,default_branch:"main"},
      issue:{number:7,pull_request:{}},comment:comment("updated")}};
  const github={rest:{
    pulls:{get:async()=>({data:pr}),list:async()=>{}},
    issues:{listComments:async()=>{}},
    repos:{
      compareCommitsWithBasehead:async({basehead})=>{
        const [from,to]=basehead.split("...");
        if (from===tip && to===head) return {data:{merge_base_commit:{sha:base}}};
        return {data:{merge_base_commit:{sha:options.unrelated?tip:from}}};
      },
      createCommitStatus:async status=>calls.push(status)
    }
  },paginate:async fn=>fn===github.rest.pulls.list ? [pr] : comments};
  return {context,github,calls,models:options.models||models,core:{setFailed:()=>{}}};
}
async function state(comments,options) {
  const d=driver(comments,options);
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls.length,1);
  assert.equal(d.calls[0].sha,head);
  assert.equal(d.calls[0].context,"review-bound");
  return d.calls[0].state;
}
const check = (data,opts={}) => state([record(data)],{
  pr:{body:"Built-by: "+data.author_model}, ...opts
});

test("only default-branch events and code enter the status job",()=>{
  assert.match(workflow,/workflow_run:/);
  assert.match(workflow,/issue_comment:/);
  assert.doesNotMatch(workflow,/pull_request_target:|^\s*pull_request:|download-artifact|head\.ref/m);
  assert.match(workflow,/ref: \$\{\{ github\.sha \}\}/);
  assert.match(workflow,/persist-credentials: false/);
  assert.match(workflow,/cancel-in-progress: false/);
});
test("the exact deployed model map controls current and historical work separately", async()=>{
  assert.equal(models[author],"openai");
  assert.equal(await check(receipt()),"success");
  const historical={...models,[old]:"openai"};
  delete historical[author];
  assert.equal(await check({...receipt(),author_model:old},{models:historical}),"success");
  assert.equal(await check(receipt(),{models:historical}),"failure");
  for(const id of [old,"gpt-6","gpt-6.3","gpt-6.3-astra-high","constructor",[author],null])
    assert.equal(await check({...receipt(),author_model:id}),"failure");
  const other={...receipt(),author_model:opus,reviews:[review(author),review(gemini)]};
  assert.equal(await check(other),"success");
  other.reviews[0]=review(old);
  assert.equal(await check(other),"failure");
});
test("owner, PR, round, head and actual merge base are mandatory",async()=>{
  for(const comments of [[],[comment("APPROVE")],[record(receipt()),record(receipt())],
      [{...record(receipt()),user:{...owner,id:8}}],[comment(marker+"\n{")]])
    assert.equal(await state(comments),"failure");
  for(const invalid of [{head_sha:base},{base_sha:tip},{pr:8},{round:4},{round:0},
    {evidence_id:""},{route:"CLEAR"},{reviews:[review(opus)]}])
    assert.equal(await check({...receipt(),...invalid}),"failure");
});
test("no coercion, same-family vote, missing effort or non-approval counts",async()=>{
  for(const bad of [author,[opus],"constructor","bogus",null,gemini,"gemini-4-neon-high","gemini-4-neon-medium"])
    assert.equal(await check({...receipt(),reviews:[review(bad),review(gemini)]}),"failure");
  for(const effort of [undefined,"","medium","HIGH",true,["high"]]){
    const r=receipt();
    assert.equal(await check({...r,author_effort:effort}),"failure");
    r.reviews[1].reviewer_effort=effort;
    assert.equal(await check(r),"failure");
  }
  for(const value of ["CHANGES","NEEDS_EVIDENCE","FINDINGS","CLEAR","BUILDER_FIXED"])
    assert.equal(await check({...receipt(),reviews:[review(opus,value),review(gemini)]}),"failure");
});
test("three rounds preserve real dissent and require independent current sign-off",async()=>{
  assert.equal(await check(fixed()),"success");
  for(const mutate of [
    r=>r.rounds.pop(), r=>r.rounds[1].round=1, r=>r.rounds[2].reviews.pop(),
    r=>r.rounds[1].author_model=old, r=>r.rounds[2].reviews[1].verdict="APPROVE",
    r=>r.rounds[0].reviews[0].reviewer_effort="low", r=>r.rounds[1].base_sha=tip,
    r=>r.rounds[0].reviews[0].findings=[], r=>r.rounds[0].reviews[0].verdict="UNKNOWN",
    r=>r.correction.findings.pop(),r=>r.correction.change="",r=>r.correction.command="",
    r=>r.correction.before.result="PASS",r=>r.correction.before.sha=head,
    r=>r.correction.after.sha=previous,r=>r.correction.after.output="",
    r=>delete r.reviews,r=>r.reviews[0]=review(author),r=>r.round=2
  ]){
    const r=fixed(); mutate(r);
    assert.equal(await check(r),"failure",String(mutate));
  }
  assert.equal(await check(fixed(),{unrelated:true}),"failure");
});
test("a human marker is revocable and cannot substitute for an agent receipt",async()=>{
  const human=record({pr:7,head_sha:head,base_sha:base,route:"HUMAN",evidence_id:"0123456789abcdef"});
  const ok=comment("<!-- human-pr-ok "+head+" -->");
  assert.equal(await state([human,ok],{pr:{body:""}}),"success");
  for(const comments of [[human],[ok],[human,record(receipt()),ok],[human,comment("edited")]])
    assert.equal(await state(comments),"failure");
});
test("the completed CI event re-reads live owner comments without loading PR code",async()=>{
  const d=driver([record(receipt())]);
  d.context.eventName="workflow_run";
  d.context.payload.workflow_run={event:"pull_request",head_sha:head,pull_requests:[{number:7}]};
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls[0].state,"success");
  d.context.payload.workflow_run.head_sha=previous;
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls.length,1);
});

test("a description cannot authorize, substitute a different builder or remove a dissent",async()=>{
  assert.equal(await state([], {pr:{body:record(receipt()).body}}),"failure");
  assert.equal(await check(receipt(),{pr:{body:"Built-by: gpt-6"}}),"failure");
  assert.equal(await check(receipt(),{pr:{body:"Built-by: gpt-6.3-astra\nBuilt-by: gpt-6"}}),"failure");
  const r=receipt();
  r.reviews[0].findings=["Unresolved"];
  assert.equal(await check(r),"failure");
  assert.equal(await state([record(receipt()),comment(marker+"\ninvalid")]),"failure");
});
test("an owner edit or deletion revokes the status and a changed base blocks it",async()=>{
  const d=driver([record(receipt())]);
  const {consume}=require("../.github/review-bound.cjs");
  await consume(d);
  d.github.paginate=async()=>[];
  await consume(d);
  assert.deepEqual(d.calls.map(s=>s.state),["success","failure"]);
  const drift=driver([record(receipt())]);
  const get=drift.github.rest.pulls.get;
  let reads=0;
  drift.github.rest.pulls.get=async()=>{
    const {data}=await get();
    return {data:++reads===1 ? data : {...data,base:{sha:previous}}};
  };
  await consume(drift);
  assert.equal(drift.calls[0].state,"failure");
});
test("preflight requires deployed code, supported independent models and a working receipt path",()=>{
  const {preflight}=require("../scripts/review-preflight.cjs");
  const repo="thepianistdirector/lore-commons";
  const args=["7",author+":high",opus+":high",gemini+":high"];
  const workflowPath=".github/workflows/review-bound.yml";
  const data={
    "":{default_branch:"main",owner},
    "/commits/main":{sha:deployed},
    "/actions/workflows/review-bound.yml":{id:23,state:"active",path:workflowPath},
    "/pulls/7":{state:"open",head:{sha:head},base:{sha:tip},body:"Built-by: "+author},
    ["/compare/"+tip+"..."+head]:{merge_base_commit:{sha:base}},
    "/issues/7/comments?per_page=1":[],
    ["/commits/"+head+"/statuses?per_page=100"]:[{context:"review-bound",state:"failure",
      creator:{login:"github-actions[bot]"},target_url:"https://github.com/"+repo+"/actions/runs/123#pr-7-"+base}],
    "/actions/runs/123":{id:123,path:workflowPath,workflow_id:23,head_sha:deployed,
      event:"workflow_run",status:"completed",conclusion:"failure"}
  };
  for(const file of [workflowPath,".github/review-bound.cjs",".github/review-models.json"])
    data["/contents/"+file+"?ref="+deployed]={content:Buffer.from(read(file)).toString("base64")};
  const run=(options={},inputs=args)=>preflight(inputs,key=>({...data,...options})[key]);
  assert.equal(run().base_sha,base);
  for(const key of Object.keys(data)) assert.throws(()=>run({[key]:null}),key);
  const statuses="/commits/"+head+"/statuses?per_page=100";
  const current=data[statuses][0];
  for (const change of [{creator:{login:"unrelated"}},{state:"pending"},
      {target_url:current.target_url.replace("#pr-7","#pr-8")},
      {target_url:current.target_url.replace(base,tip)}])
    assert.throws(()=>run({[statuses]:[{...current,...change},current]}));
  for(const bad of [{conclusion:"startup_failure"},{head_sha:head},{event:"pull_request"},{status:"queued"}])
    assert.throws(()=>run({"/actions/runs/123":{...data["/actions/runs/123"],...bad}}));
  for (const id of ["gpt-6:high",old+":high",author+":medium",author,author+":high:more"])
    assert.throws(()=>run({},["7",id,...args.slice(2)]));
  assert.throws(()=>run({},[...args.slice(0,3),author+":high"]));
  assert.throws(()=>run({"/actions/workflows/review-bound.yml":{id:23,state:"disabled_manually",path:workflowPath}}));
  assert.throws(()=>run({["/contents/.github/review-models.json?ref="+deployed]:{content:"e30="}}));
});

test("workflow entrypoint loads only the two trusted files and propagates failures",async()=>{
  const source=workflow.split("script: |\n")[1];
  const run=new (async()=>{}).constructor("require","github","context","core",source);
  const loads=[];
  const local=file=>{
    assert.ok(["./.github/review-bound.cjs","./.github/review-models.json"].includes(file));
    loads.push(file);
    return require("."+file);
  };
  for(const comments of [[record(receipt())],[]]){
    const d=driver(comments);
    const failures=[];
    await run(local,d.github,d.context,{setFailed:message=>failures.push(message)});
    assert.equal(d.calls[0].state,comments.length?"success":"failure");
    assert.equal(failures.length,comments.length?0:1);
    assert.match(d.calls[0].target_url,new RegExp("#pr-7-"+base+"$"));
  }
  assert.equal(loads.length,4);
});
test("a receipt withdrawn during evaluation cannot leave a successful status",async()=>{
  const d=driver([record(receipt())]);
  let reads=0;
  d.github.paginate=async()=>++reads===1 ? [record(receipt())] : [];
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls[0].state,"failure");
});
test("a builder correction requires an actual final-round finding",async()=>{
  const r=fixed();
  r.rounds[2].reviews=[review(opus),review(author,"CLEAR")];
  assert.equal(await check(r),"failure");
});
test("missing workflow PR lists are resolved by exact live head, never by branch name",async()=>{
  const d=driver([record(receipt())]);
  d.context.eventName="workflow_run";
  d.context.payload.workflow_run={event:"pull_request",head_sha:head,pull_requests:[]};
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls[0].state,"success");
  d.context.payload.workflow_run.head_sha=previous;
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls.length,1);
});
