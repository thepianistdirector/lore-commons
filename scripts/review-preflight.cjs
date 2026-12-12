// SPDX-License-Identifier: AGPL-3.0-only
"use strict";
// Read-only. Validate the consumer and receipt path before scheduling any audit.
const {execFileSync} = require("node:child_process");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {family, matchesAttribution} = require("../.github/review-bound.cjs");
const repo = "thepianistdirector/lore-commons";
const workflow = ".github/workflows/review-bound.yml";

function read(path) {
  return JSON.parse(execFileSync("gh",["api","repos/"+repo+path],
    {encoding:"utf8",stdio:["ignore","pipe","pipe"]}));
}
function check(ok,reason) {
  if (!ok) throw new Error(reason);
}
function preflight(args,get=read) {
  const [number,...participants] = args;
  check(args.length===4 && /^[1-9]\d*$/.test(number),"Expected PR and three model:effort pairs");
  const project=get("");
  check(project?.owner?.type==="User" && project.default_branch,"Missing owner receipt path");
  const {sha}=get("/commits/"+encodeURIComponent(project.default_branch));
  const deployed=get("/actions/workflows/review-bound.yml");
  check(deployed?.state==="active" && deployed.path===workflow,"Consumer is not active");
  for(const file of [workflow,".github/review-bound.cjs",".github/review-models.json"]) {
    const remote=get("/contents/"+file+"?ref="+sha);
    check(remote?.content && Buffer.from(remote.content,"base64").equals(
      readFileSync(join(__dirname,"..",file))),"Local and deployed policy differ at "+file);
  }
  const {models}=require("../.github/review-models.json");
  const families=participants.map(pair=>{
    const parts=pair.split(":");
    check(parts.length===2,"Missing model or effort");
    return family(models,...parts);
  });
  check(new Set(families).size===3,"Independent review families required");
  const pr=get("/pulls/"+number);
  check(pr?.state==="open" && matchesAttribution(pr,participants[0].split(":")[0]),
    "Open PR with the exact builder required");
  const head=pr.head.sha;
  const base=get("/compare/"+pr.base.sha+"..."+head)?.merge_base_commit?.sha;
  check([head,base,sha].every(s=>typeof s==="string" && /^[a-f0-9]{40}$/.test(s)),
    "Missing current revision");
  check(Array.isArray(get("/issues/"+number+"/comments?per_page=1")),"Receipt path unavailable");
  // GitHub returns full status records newest first. Require the creator of
  // the latest matching record, even if an older run would have passed.
  const statuses=get("/commits/"+head+"/statuses?per_page=100");
  const status=statuses?.find(s=>s.context==="review-bound");
  const prefix="https://github.com/"+repo+"/actions/runs/";
  check(status?.creator?.login==="github-actions[bot]" && status.target_url?.startsWith(prefix),
    "No action status on this head");
  const [id,binding,...extra]=status.target_url.slice(prefix.length).split("#");
  check(/^[1-9]\d*$/.test(id) && !extra.length && binding==="pr-"+number+"-"+base,
    "No consumer run for this PR and merge base");
  const run=get("/actions/runs/"+id);
  check(String(run?.id)===id && run.workflow_id===deployed.id && run.path===workflow &&
    run.head_sha===sha && run.status==="completed" && ["workflow_run","issue_comment"].includes(run.event) &&
    ["success","failure"].includes(status.state) && run.conclusion===status.state,
    "No completed trusted evaluation on the deployed policy");
  return {pr:Number(number),head_sha:head,base_sha:base,policy_sha:sha,run_id:id};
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
