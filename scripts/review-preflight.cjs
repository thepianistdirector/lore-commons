// SPDX-License-Identifier: AGPL-3.0-only
"use strict";
// Read-only. Validate the consumer and receipt path before scheduling any audit.
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {family,declaration,hash,missing} = require("../.github/review-bound.cjs");
const repo = "thepianistdirector/lore-commons";
const workflow = ".github/workflows/review-bound.yml";

function read(path) {
  return JSON.parse(execFileSync("gh",["api","--method","GET",path==="user"?"user":"repos/"+repo+path],
    {encoding:"utf8",timeout:15000,stdio:["ignore","pipe","pipe"]}));
}
function check(ok,reason) {
  if (!ok) throw new Error(reason);
}
function preflight(args,get=read) {
  const [number,...participants] = args;
  check(args.length===4 && /^[1-9]\d*$/.test(number),"Expected PR and three model:effort pairs");
  const project=get("");
  check(project?.owner?.type==="User" && project.default_branch,"Missing owner receipt path");
  const policy="/commits/"+encodeURIComponent(project.default_branch);
  const {sha}=get(policy);
  const deployed=get("/actions/workflows/review-bound.yml");
  check(deployed?.state==="active" && deployed.path===workflow,"Consumer is not active");
  for(const file of [workflow,".github/workflows/review-metadata.yml","scripts/review-preflight.cjs",
      ".github/review-bound.cjs",".github/review-models.json"]) {
    const remote=get("/contents/"+file+"?ref="+sha);
    check(remote?.content && Buffer.from(remote.content,"base64").equals(
      readFileSync(join(__dirname,"..",file))),"Local and deployed policy differ at "+file);
  }
  const {models}=require("../.github/review-models.json");
  const pr=get("/pulls/"+number);
  check(pr?.number===Number(number) && pr.state==="open" && !pr.merged && pr.locked===false &&
    pr.base.repo.full_name===repo,"Open, unlocked PR in this repository required");
  const declared=declaration(pr,models,project.owner);
  const families=participants.map((pair,index)=>{
    if (index===0 && pair==="external") {
      check(declared.model==="external","External author mismatch");
      return declared.provider;
    }
    const parts=pair.split(":");
    check(parts.length===2,"Missing model or effort");
    if (index===0) check(declared.model===parts[0] && declared.effort===parts[1],
      "Builder and effort must match the declaration");
    return family(models,...parts);
  });
  check(new Set(families).size===3,"Independent review families required");
  const head=pr.head.sha;
  const branch="/branches/"+encodeURIComponent(pr.base.ref);
  const target=get(branch).commit.sha;
  const base=get("/compare/"+target+"..."+head)?.merge_base_commit?.sha;
  check([head,base,sha,target].every(s=>typeof s==="string" && /^[a-f0-9]{40}$/.test(s)),
    "Missing current revision");
  check(Number.isSafeInteger(project.owner.id) && project.permissions?.push===true &&
    get("user")?.id===project.owner.id && Array.isArray(get("/issues/"+number+"/comments?per_page=1")),"Receipt path unavailable");
  // GitHub returns full status records newest first. Require the creator of
  // the latest matching record, even if an older run would have passed.
  const statuses=get("/commits/"+head+"/statuses?per_page=100");
  const status=statuses?.find(s=>s.context==="review-bound");
  const prefix="https://github.com/"+repo+"/actions/runs/";
  check(status?.creator?.login==="github-actions[bot]" && status.target_url?.startsWith(prefix),
    "No action status on this head");
  const [id,binding,...extra]=status.target_url.slice(prefix.length).split("#");
  check(/^[1-9]\d*$/.test(id) && !extra.length && binding==="pr-"+number+"-"+base+"-"+target+"-"+hash(pr.body),
    "No consumer run for this PR and merge base");
  const run=get("/actions/runs/"+id);
  check(String(run?.id)===id && run.workflow_id===deployed.id && run.path===workflow &&
    run.head_sha===sha && run.status==="completed" && ["workflow_run","issue_comment"].includes(run.event) &&
    (status.state==="success" || (status.state==="failure" && status.description===missing)) &&
    run.conclusion===status.state,
    "No completed trusted evaluation on the deployed policy");
  const live=get("/pulls/"+number);
  check(live.state==="open" && !live.merged && live.locked===false && live.body===pr.body &&
    live.head.sha===head && live.user.id===pr.user.id && live.base.ref===pr.base.ref &&
    get(branch).commit.sha===target && get(policy).sha===sha,"Changed during preflight");
  return {pr:Number(number),target_sha:target,head_sha:head,base_sha:base,policy_sha:sha,run_id:id};
}
if (require.main===module) {
  try { console.log(JSON.stringify(preflight(process.argv.slice(2)))); }
  catch (error) {
    console.error("Audit blocked. "+(error.status || error instanceof TypeError ?
      "Could not verify GitHub evidence." : error.message));
    process.exitCode=1;
  }
}
module.exports={preflight};
