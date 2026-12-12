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
const owner = {login:"thepianistdirector",id:42,type:"User"};
const marker = "<!-- review-bound v2 -->";
const project="thepianistdirector/lore-commons";
const built = model => "Built-by: "+model+"\nBuilt-by-effort: high";
const hash = body => require("node:crypto").createHash("sha256").update(body.trim()).digest("hex");
let sequence=0;
const comment = (body,user=owner) => ({user,body,id:++sequence,
  created_at:"2026-12-12T00:00:00Z",updated_at:"2026-12-12T00:00:00Z"});
const record = data => comment(marker+"\n" + JSON.stringify({
  pr_body_sha256:hash(data.author_model ? built(data.author_model) : ""),target_sha:tip,...data}));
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
  const calls=[], pr={number:7,state:"open",user:owner,
    base:{sha:tip,ref:"stack",repo:{full_name:project}},head:{sha:head,repo:{full_name:project}},
    body:built(author), ...options.pr};
  const context={repo:{owner:owner.login,repo:"lore-commons"},runId:123,sha:deployed,
    eventName:"issue_comment",payload:{repository:{owner,default_branch:"main"},
      issue:{number:7,pull_request:{}},comment:comment("updated")}};
  const github={
    graphql:async()=>({repository:{pullRequest:{timelineItems:{
      nodes:[],pageInfo:{hasNextPage:false}
    }}}}),
    rest:{
    pulls:{get:async()=>({data:pr}),list:async()=>{}},
    issues:{listComments:async()=>{}},
    repos:{
      listCommitStatusesForRef:async()=>{},
      getBranch:async({branch})=>({data:{commit:{sha:branch==="main"?deployed:tip}}}),
      compareCommitsWithBasehead:async({basehead})=>{
        const [from,to]=basehead.split("...");
        if (from===tip) return {data:{merge_base_commit:{sha:base}}};
        return {data:{merge_base_commit:{sha:options.unrelated?tip:from}}};
      },
      createCommitStatus:async status=>calls.push(status)
    }
  },paginate:async fn=>{
    if (fn===github.rest.pulls.list) return [pr];
    if (fn===github.rest.repos.listCommitStatusesForRef)
      return calls.map(s=>({...s,creator:{login:"github-actions[bot]"}})).reverse();
    return comments;
  }};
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
  pr:{body:built(data.author_model)}, ...opts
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
  assert.equal(await state([human,ok],{pr:{body:"",user:{...owner,id:77}}}),"success");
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
function planFixture(){
  const {preflight}=require("../scripts/review-preflight.cjs");
  const repo="thepianistdirector/lore-commons";
  const args=["7",author+":high",opus+":high",gemini+":high"];
  const workflowPath=".github/workflows/review-bound.yml";
  const data={
    "":{default_branch:"main",owner,permissions:{push:true}},
    "user":owner,
    "/branches/stack":{commit:{sha:tip}},
    "/commits/main":{sha:deployed},
    "/actions/workflows/review-bound.yml":{id:23,state:"active",path:workflowPath},
    "/pulls/7":{state:"open",number:7,locked:false,user:owner,head:{sha:head},
      base:{ref:"stack",repo:{full_name:repo}},body:built(author)},
    ["/compare/"+tip+"..."+head]:{merge_base_commit:{sha:base}},
    "/issues/7/comments?per_page=1":[],
    ["/commits/"+head+"/statuses?per_page=100"]:[{context:"review-bound",state:"failure",
      description:"Need two independent cross-family approvals",creator:{login:"github-actions[bot]"},target_url:"https://github.com/"+repo+"/actions/runs/123#pr-7-"+base+"-"+tip+"-"+hash(built(author))}],
    "/actions/runs/123":{id:123,path:workflowPath,workflow_id:23,head_sha:deployed,
      event:"workflow_run",status:"completed",conclusion:"failure"}
  };
  for(const file of [workflowPath,".github/workflows/review-metadata.yml","scripts/review-preflight.cjs",".github/review-bound.cjs",".github/review-models.json"])
    data["/contents/"+file+"?ref="+deployed]={content:Buffer.from(read(file)).toString("base64")};
  const run=(options={},inputs=args)=>preflight(inputs,key=>({...data,...options})[key]);
  return {run,data,args};
}
test("preflight requires deployed code, supported independent models and a working receipt path",()=>{
  const {run,data,args}=planFixture();
  assert.equal(run().base_sha,base);
  for (const change of [{locked:true},{body:built(author)+"!"},{body:built(author).replace("high","xhigh")}])
    assert.throws(()=>run({"/pulls/7":{...data["/pulls/7"],...change}}));
  assert.throws(()=>run({user:{id:99}}));
  assert.throws(()=>run({"":{...data[""],permissions:{push:false}}}));
  assert.throws(()=>run({},["7","external",...args.slice(2)]));
  for(const key of Object.keys(data)) assert.throws(()=>run({[key]:null}),key);
  const statuses="/commits/"+head+"/statuses?per_page=100";
  const current=data[statuses][0];
  const external={...data["/pulls/7"],user:{id:99,type:"User"},body:"External"};
  const extPlan=["7","external",...args.slice(2)];
  const ext={...current,target_url:current.target_url.replace(hash(built(author)),hash(external.body))};
  assert.equal(run({"/pulls/7":external,[statuses]:[ext]},extPlan).base_sha,base);
  assert.throws(()=>run({"/pulls/7":{...external,user:owner},[statuses]:[ext]},extPlan));
  for (const change of [{description:"Invalid receipt"},{creator:{login:"unrelated"}},{state:"pending"},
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
    assert.match(d.calls[0].target_url,new RegExp("#pr-7-"+base+"-"+tip+"-"+hash(built(author))+"$"));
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

// Only synthetic identities, histories and receipts are evaluated below.
const packet = row => comment("<!-- review-bound v1 -->\n```json\n"+JSON.stringify(row)+"\n```");
function historical(fixed=true) {
  const digest="8".repeat(64), quota="9".repeat(64);
  const pin={candidate:head,base,reviewed:fixed?previous:head,round:3,digest,
    opus:"APPROVE",astra:fixed?"FINDINGS":"CLEAR"};
  const archive={repository:project,pulls:{7:pin},quotaEvidence:quota,sources:{}};
  const common={head_sha:head,base_sha:base,author_model:author,author_effort:"high",
    pr_body_sha256:hash(built(author)),round:3,evidence_sha256:digest};
  const final={...common,repo:project,pull_number:7,target_sha:tip,mode:"neon-quota-outage",
    quota_evidence_sha256:quota,kind:"grouped_review",verdict:"RECORDED"};
  const rows=[],rounds=[];
  for (const round of fixed?[1,2,3]:[3]) {
    const revision=fixed?[null,"1".repeat(40),"2".repeat(40),previous][round]:head;
    const pair={...common,round,head_sha:revision};
    archive.sources[round]={opus:String(2*round-1).repeat(64),astra:String(2*round).repeat(64)};
    const technical=rows.length+1;
    rounds.push({round,head_sha:revision,base_sha:base,technical,supplementary:technical+1});
    rows.push({...pair,review_id:archive.sources[round].opus,reviewer_model:opus,effort:"high",
      verdict:round===3?"APPROVE":"CHANGES",findings:round===3?[]:["A"]});
    rows.push({...pair,review_id:archive.sources[round].astra,reviewer_model:author,effort:"high",
      verdict:fixed?"FINDINGS":"CLEAR",findings:fixed?["B"]:[]});
  }
  if (fixed) Object.assign(final,{kind:"builder_correction",verdict:"BUILDER_FIXED",rounds,
    reviewed_parent:previous,check_run_id:101,checks:"Regression and CI passed",
    fixes:["A","B"].map(id=>({id,finding:"Invalid input",correction:"Check field",test:"node --test",
      before:"FAIL accepted input",after:"PASS rejected input"}))});
  else Object.assign(final,{technical:1,supplementary:2});
  const commit={sha:head,parents:[{sha:previous}]};
  const run={id:101,event:"pull_request",path:".github/workflows/ci.yml",head_sha:head,
    repository:{full_name:project},head_repository:{full_name:project},status:"completed",
    conclusion:"success",pull_requests:[{number:7,head:{sha:head}}]};
  return {rows,final,archive,commit,run};
}
async function exercise(fixed,mutate=()=>{},change=()=>{}){
  const f=historical(fixed);
  mutate(f);
  const comments=[...f.rows,f.final].map((r,i)=>({...packet(r),id:i+1}));
  const d=driver(comments);
  d.groupedReviews=f.archive;
  d.github.rest.repos.getCommit=async({ref})=>({data:ref===head?f.commit:null});
  d.request=async (url,options)=>{
    assert.equal(url,"https://api.github.com/repos/"+project+"/actions/runs/101");
    assert.equal(options.redirect,"error");
    assert.equal(options.headers,undefined);
    return {ok:true,json:async()=>f.run};
  };
  change(comments,d);
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls.length,1);
  return d.calls[0].state;
}
test("the deployed registry keeps historical identities separate and pins one correction",()=>{
  const policy=JSON.parse(read(".github/review-models.json"));
  assert.equal(policy.historicalModels[old],"openai");
  assert.equal(policy.models[old],undefined);
  const archive=policy.groupedReviews;
  assert.equal(archive.repository,"thepianistdirector/lore-commons");
  assert.deepEqual(Object.keys(archive.pulls),["21"]);
  assert.equal(hash(JSON.stringify(archive)),"6f76382ec59ec0423a2ecd7151de3ba3eec02729de540c71867ddc2bfed51eac");
});
test("a pinned direct pair or a verified correction can qualify, never the digest alone",async()=>{
  for (const fixed of [true,false]){
    assert.equal(await exercise(fixed),"success");
    for(const mutate of [
      f=>f.archive={},f=>f.archive.repository="another/repo",f=>f.archive.pulls[7].candidate=tip,
      f=>f.archive.pulls[7].reviewed=tip,f=>f.archive.pulls[7].base=tip,
      f=>f.final.evidence_sha256="1".repeat(64),f=>f.final.target_sha=base,
      f=>f.final.pr_body_sha256=hash("stale"),f=>f.final.quota_evidence_sha256="",
      f=>f.final.author_effort="low",f=>f.final.pull_number=32,f=>f.final.mode="unknown",
      f=>f.rows[0].review_id="0".repeat(64),f=>f.rows[1].effort="medium",
      f=>f.rows[0].reviewer_model=author,f=>f.rows[1].reviewer_model=old,
      f=>f.rows.at(-1).verdict="UNVERIFIED",f=>f.rows.at(-1).verdict="APPROVE",
      f=>f.rows.at(-2).verdict="CHANGES",f=>f.rows.at(-2).findings=["unresolved"],
      f=>f.rows.at(-1).pr_body_sha256=hash("different"),
    ]) assert.equal(await exercise(fixed,mutate),"failure",String(mutate));
    for(const change of [
      c=>c[0].user={...owner,id:9}, c=>c[0].updated_at="edited",c=>c[0].body+="\nextra",
      c=>c[0].body="<!-- review-bound v1 -->\n{",c=>c.splice(0,1),
      c=>c.push(packet({verdict:"REVOKED"})),c=>c.push(comment("<!-- review-bound v1 -->")),
      c=>c.splice(-2,0,packet({verdict:"CHANGES",reviewer_model:opus,head_sha:previous})),
      (c,d)=>d.github.paginate=async fn=>fn===d.github.rest.pulls.list?
        [{number:7,head:{sha:head}},{number:8,head:{sha:head}}]:c,
    ]) assert.equal(await exercise(fixed,undefined,change),"failure",String(change));
  }
});
test("all findings, original round order, parent and repository CI are required",async()=>{
  for (const mutate of [
    f=>f.final.rounds.pop(),f=>f.final.rounds[0].technical=2,f=>f.rows[1].findings=[],
    f=>f.rows[2].head_sha=previous,f=>f.rows[2].base_sha=tip,f=>f.rows[3].verdict="UNVERIFIED",
    f=>f.rows[3].review_id=f.rows[1].review_id,f=>f.final.fixes.pop(),
    f=>f.final.fixes[1].id="A",f=>f.final.fixes[0].before=f.final.fixes[0].after,
    f=>f.final.fixes[0].test="",f=>f.final.reviewed_parent=base,f=>f.commit.parents.push({sha:base}),
    f=>f.commit.parents[0].sha=head,f=>f.run.conclusion="failure",f=>f.run.status="queued",
    f=>f.run.path="other.yml",f=>f.run.event="push",f=>f.run.pull_requests[0].number=8,
    f=>f.run.head_repository.full_name="fork/repo",f=>f.run.repository.full_name="fork/repo",
    f=>f.run.head_sha=previous,f=>f.run.id=44,f=>f.final.checks=""
  ]) assert.equal(await exercise(true,mutate),"failure",String(mutate));
});
test("revocation between two otherwise correctly referenced results still wins",async()=>{
  for(const fixed of [false,true]){
    assert.equal(await exercise(fixed,f=>{
      const step=fixed?f.final.rounds.at(-1):f.final;
      f.rows.splice(-1,0,{...f.rows.at(-2),verdict:"CHANGES",findings:["withdrawn"]});
      step.supplementary++;
    }),"failure");
  }
});
test("ordinary owner votes are bound to body and effort and a later objection withdraws them",async()=>{
  const row={head_sha:head,base_sha:base,round:1,author_model:author,author_effort:"high",
    pr_body_sha256:hash(built(author)),effort:"high",verdict:"APPROVE",reviewer_model:opus,findings:[]};
  const votes=()=>[packet(row),packet({...row,reviewer_model:gemini})];
  assert.equal(await state(votes()),"success");
  for (const change of [{verdict:"CHANGES",effort:undefined},{verdict:"REVOKED",reviewer_model:"unknown"},
      {verdict:"APPROVE",findings:["open"]},{effort:"medium"}])
    assert.equal(await state([...votes(),packet({...row,...change})]),"failure");
  assert.equal(await state([...votes(),record(receipt())]),"failure");
  for(const body of [built(author)+"!",built(author).replace("high","xhigh"),"Built-by: gpt-6", ""])
    assert.equal(await state(votes(),{pr:{body}}),"failure");
  assert.equal(await state([packet(row),packet({...row,reviewer_model:author})]),"failure");
});
test("metadata notifications have no checkout or permissions",()=>{
  const notice=read(".github/workflows/review-metadata.yml");
  assert.match(notice,/types: \[edited\]/);
  assert.match(notice,/permissions: \{\}/);
  assert.doesNotMatch(notice,/uses:|checkout|script:|write|\$\{\{/);
  assert.match(workflow,/workflows: \[ci, Review metadata\]/);
  assert.doesNotMatch(workflow,/pull_request_target|download-artifact|head_sha|head_ref/);
  assert.deepEqual(workflow.match(/^\s+\S+: write$/gm),["  statuses: write"]);
});
test("neither the policy PR nor an external author can authorize an archived pair",async()=>{
  for(const fixed of [false,true]){
    assert.equal(await exercise(fixed,f=>{
      f.final.pull_number=32;
      f.archive.pulls[32]=f.archive.pulls[7];
      f.run.pull_requests[0].number=32;
    },(c,d)=>{
      d.context.payload.issue.number=32;
      const get=d.github.rest.pulls.get;
      d.github.rest.pulls.get=async()=>({data:{...(await get()).data,number:32}});
      d.github.paginate=async fn=>fn===d.github.rest.pulls.list?[{number:32,head:{sha:head}}]:c;
    }),"failure");
    assert.equal(await exercise(fixed,undefined,(c,d)=>{
      const get=d.github.rest.pulls.get;
      d.github.rest.pulls.get=async()=>({data:{...(await get()).data,user:{...owner,id:77}}});
    }),"failure");
  }
});
test("stale target, changed default, closed PR and edited owner metadata fail closed",async()=>{
  for (const branch of ["main","stack"]) {
    const d=driver([record(receipt())]);
    const get=d.github.rest.repos.getBranch;
    let count=0;
    d.github.rest.repos.getBranch=async args=>args.branch===branch && ++count>1 ?
      {data:{commit:{sha:previous}}}:get(args);
    await require("../.github/review-bound.cjs").consume(d);
    assert.deepEqual(d.calls.map(c=>c.state),["failure"]);
  }
  const d=driver([record(receipt())]);
  const get=d.github.rest.pulls.get;
  let reads=0;
  d.github.rest.pulls.get=async()=>++reads===1?get():{data:{state:"closed"}};
  await require("../.github/review-bound.cjs").consume(d);
  assert.equal(d.calls.length,0);
  assert.equal(await state([{...record(receipt()),updated_at:"edited"}]),"failure");
  assert.equal(await check({...receipt(),target_sha:base}),"failure");
  assert.equal(await check({...receipt(),pr_body_sha256:hash("other")}),"failure");
});
test("external work requires independent votes and a separate owner marker in v1",async()=>{
  const vote={head_sha:head,base_sha:base,round:1,author_model:"external",findings:[],
    pr_body_sha256:hash("External"),effort:"high",verdict:"APPROVE"};
  const approvals=[packet({...vote,reviewer_model:opus}),packet({...vote,reviewer_model:gemini})];
  const comments=[...approvals,comment("<!-- human-pr-ok "+head+" -->")];
  const options={pr:{body:"External",user:{...owner,id:88}}};
  assert.equal(await state(comments,options),"success");
  assert.equal(await state(approvals,options),"failure");
  assert.equal(await state(comments,{pr:{body:"External"}}),"failure");
  assert.equal(await state(comments,{pr:{...options.pr,body:built(author)}}),"failure");
});
test("a correction cannot use two passing outputs or reuse one observation",async()=>{
  for (const change of [{before:"PASS still passing"},{after:"FAIL still failing"},
      {before:"FAIL same",after:"PASS same"},{after:"PASS"}])
    assert.equal(await exercise(true,f=>Object.assign(f.final.fixes[0],change)),"failure");
});
test("the Lore Commons correction cannot substitute unrelated early rounds",async()=>{
  // Inject a synthetic archive with arbitrary ancestors but internally consistent IDs.
  const result=await exercise(true,f=>{
    f.final.pull_number=21;
    f.archive.pulls[21]=f.archive.pulls[7];
    f.run.pull_requests[0].number=21;
  },(c,d)=>{
    d.context.payload.issue.number=21;
    const get=d.github.rest.pulls.get;
    d.github.rest.pulls.get=async()=>({data:{...(await get()).data,number:21}});
    d.github.paginate=async fn=>fn===d.github.rest.pulls.list?[{number:21,head:{sha:head}}]:c;
  });
  assert.equal(result,"failure");
});
test("inaccessible or inconclusive public CI evidence never qualifies",async()=>{
  for (const request of [async()=>{throw new Error("offline")},async()=>({ok:false}),
      async()=>({ok:true,json:async()=>({})})])
    assert.equal(await exercise(true,undefined,(c,d)=>d.request=request),"failure");
});

const {consume,missing}=require("../.github/review-bound.cjs");
const ballot=(model,extra={})=>packet({
  head_sha:head,base_sha:base,round:1,author_model:author,author_effort:"high",
  pr_body_sha256:hash(built(author)),effort:"high",verdict:"APPROVE",
  reviewer_model:model,findings:[],...extra
});
const objection=()=>ballot(opus,{verdict:"CHANGES",findings:["A"]});
const freshVotes=()=>[ballot(opus),ballot(gemini)];
async function evaluate(d){
  const count=d.calls.length;
  await consume(d);
  assert.equal(d.calls.length,count+1);
  return d.calls.at(-1);
}
function wakeFromCI(d){
  d.context.eventName="workflow_run";
  d.context.payload.workflow_run={event:"pull_request",head_sha:head};
}
test("F1 removing an observed objection cannot restore old approvals on a later run",async()=>{
  const comments=freshVotes(),d=driver(comments);
  assert.equal((await evaluate(d)).state,"success");
  comments.push(objection());
  assert.equal((await evaluate(d)).state,"failure");
  comments.pop();
  wakeFromCI(d);
  assert.equal((await evaluate(d)).state,"failure");
  comments.push(ballot(opus));
  assert.equal((await evaluate(d)).state,"failure");
  comments.push(ballot(gemini));
  assert.equal((await evaluate(d)).state,"success");
});
test("F1 a deletion or an edit hiding a withdrawal blocks replay across notifications",async()=>{
  for (const action of ["deleted","edited"]) {
    const d=driver(freshVotes()),removed=objection();
    Object.assign(d.context.payload,{action,comment:removed});
    if (action==="edited") {
      d.context.payload.changes={body:{from:removed.body}};
      d.context.payload.comment={...removed,body:"No public review here"};
    }
    assert.equal((await evaluate(d)).state,"failure");
    wakeFromCI(d);
    assert.equal((await evaluate(d)).state,"failure");
  }
});
test("F1 a missed owner deletion on another timeline page requires newer evidence",async()=>{
  const comments=freshVotes(),d=driver(comments);
  const later="2026-12-12T00:01:00Z";
  const deletion={createdAt:later,deletedCommentAuthor:{__typename:"User",databaseId:owner.id}};
  d.github.graphql=async (query,args)=>{
    assert.match(query,/COMMENT_DELETED_EVENT/);
    assert.equal(args.number,7);
    const second=args.cursor==="next";
    return {repository:{pullRequest:{timelineItems:{
      nodes:second?[deletion]:[{...deletion,deletedCommentAuthor:{__typename:"User",databaseId:76}}],
      pageInfo:{hasNextPage:!second,endCursor:second?null:"next"}
    }}}};
  };
  assert.equal((await evaluate(d)).state,"failure");
  const time="2026-12-12T00:02:00Z";
  comments.push(...freshVotes().map(c=>({...c,created_at:time,updated_at:time})));
  assert.equal((await evaluate(d)).state,"success");
});
test("F1 unavailable deletion history or status history cannot authorize evidence",async()=>{
  for(const unavailable of ["timeline","statuses"]){
    const d=driver(freshVotes());
    if(unavailable==="timeline") d.github.graphql=async()=>({repository:null});
    else {
      const list=d.github.paginate;
      d.github.paginate=async(fn,args)=>{
        if(fn===d.github.rest.repos.listCommitStatusesForRef) throw new Error("offline");
        return list(fn,args);
      };
    }
    assert.equal((await evaluate(d)).state,"failure");
  }
});
test("F1 a visible objection still allows a fresh independent endorsement",async()=>{
  assert.equal(await state([...freshVotes(),objection(),ballot(opus,{round:2})]),"success");
});
test("F2 preserved earlier v1 evidence permits preflight without a current vote",async()=>{
  const history=[ballot(opus,{head_sha:previous}),ballot(gemini,{
    head_sha:previous,verdict:"CHANGES",findings:["A"]})];
  const d=driver(history);
  const status=await evaluate(d);
  assert.equal(status.state,"failure");
  assert.equal(status.description,missing);
  const {run}=planFixture();
  const key="/commits/"+head+"/statuses?per_page=100";
  assert.equal(run({[key]:[{...status,creator:{login:"github-actions[bot]"}}]}).head_sha,head);
  history.push(ballot(gemini));
  assert.equal((await evaluate(d)).state,"failure");
  history.push(ballot(opus));
  assert.equal((await evaluate(d)).state,"success");
});
test("F2 malformed history and current objections cannot look like a clean preflight",async()=>{
  const {run}=planFixture();
  for(const changes of [
    {head_sha:previous,base_sha:"bad"},{head_sha:previous,effort:"low"},
    {head_sha:previous,verdict:"UNKNOWN"},{head_sha:previous,pr_body_sha256:"bad"},
    {head_sha:previous,verdict:"CHANGES",findings:[]},{head_sha:previous,round:0},
    {head_sha:previous,reviewer_model:"alias"},{verdict:"CHANGES",findings:["A"]},
    {pr_body_sha256:hash("stale")},{effort:"medium"}
  ]){
    const status=await evaluate(driver([ballot(opus,changes)]));
    assert.equal(status.state,"failure");
    assert.notEqual(status.description,missing);
    assert.throws(()=>run({["/commits/"+head+"/statuses?per_page=100"]:
      [{...status,creator:{login:"github-actions[bot]"}}]}));
  }
});
