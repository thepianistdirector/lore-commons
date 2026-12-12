// SPDX-License-Identifier: AGPL-3.0-only
"use strict";
// Only the default-branch workflow loads this file. PR metadata cannot grant a vote.
const marker = "<!-- review-bound v2 -->";
const sha = s => typeof s === "string" && /^[a-f0-9]{40}$/.test(s);
const text = s => typeof s === "string" && s.trim().length > 0;
const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
const fields = (v,keys) => object(v) && Object.keys(v).length === keys.length &&
  keys.every(k => Object.hasOwn(v,k));
const assert = ok => { if (!ok) throw new Error("Invalid review evidence"); };

function family(models, model, effort) {
  assert(object(models) && typeof model === "string" && Object.hasOwn(models,model));
  assert(["high","xhigh"].includes(effort) && !model.endsWith("-medium"));
  const provider = models[model];
  assert(["openai","anthropic","google"].includes(provider));
  return provider;
}

// A conflicting attribution can block a receipt. It can never supply the
// identity, effort or verdict needed to authorize a status.
function matchesAttribution(pr, model) {
  const labels = (pr.body || "").split(/\r?\n/).filter(line => /^Built-by:/i.test(line));
  return labels.length === 1 && labels[0].trim() === "Built-by: "+model;
}

function independent(models,author, reviews) {
  assert(Array.isArray(reviews) && reviews.length === 2);
  const families = new Set([author]);
  for (const review of reviews) {
    assert(fields(review,["reviewer_model","reviewer_effort","verdict","findings"]));
    assert(review.verdict === "APPROVE" && Array.isArray(review.findings) && !review.findings.length);
    families.add(family(models,review.reviewer_model,review.reviewer_effort));
  }
  assert(families.size === 3);
}

// Historical technical and supplementary outcomes are separate from approvals.
// Repeated heads are valid when a second round picked up unchanged work.
async function corrections(rec,models,ancestor) {
  assert(rec.round === 3 && Array.isArray(rec.rounds) && rec.rounds.length === 3);
  const found = new Set();
  let previous = rec.base_sha;
  for (const [i,round] of rec.rounds.entries()) {
    assert(fields(round,["round","head_sha","base_sha","author_model","author_effort","reviews"]));
    assert(round.round === i+1 && sha(round.head_sha) && round.head_sha !== rec.head_sha &&
      round.head_sha !== rec.base_sha && round.base_sha === rec.base_sha);
    assert(round.author_model === rec.author_model);
    const author = family(models,round.author_model,round.author_effort);
    assert(Array.isArray(round.reviews) && round.reviews.length === 2);
    const seen = new Set();
    for (const [slot,review] of round.reviews.entries()) {
      assert(fields(review,["reviewer_model","reviewer_effort","verdict","findings"]));
      const provider = family(models,review.reviewer_model,review.reviewer_effort);
      assert(!seen.has(provider));
      seen.add(provider);
      if (slot === 0) {
        assert(provider !== author && ["APPROVE","CHANGES","NEEDS_EVIDENCE"].includes(review.verdict));
      } else {
        assert(["CLEAR","FINDINGS"].includes(review.verdict));
      }
      const negative = !["APPROVE","CLEAR"].includes(review.verdict);
      assert(Array.isArray(review.findings) && review.findings.every(text) &&
        (review.findings.length > 0) === negative);
      for (const finding of review.findings) found.add(finding);
    }
    if (round.round === 3) assert(round.reviews.some(r => r.findings.length > 0));
    if (previous !== round.head_sha) assert(await ancestor(previous,round.head_sha));
    previous = round.head_sha;
  }
  assert(await ancestor(previous,rec.head_sha));
  const fix = rec.correction;
  assert(fields(fix,["findings","change","command","before","after"]));
  assert(found.size && Array.isArray(fix.findings) && fix.findings.length === found.size &&
    new Set(fix.findings).size === found.size && fix.findings.every(f => found.has(f)));
  assert(text(fix.change) && text(fix.command));
  for (const [run,revision,result] of [[fix.before,previous,"FAIL"],[fix.after,rec.head_sha,"PASS"]]) {
    assert(fields(run,["sha","result","output"]));
    assert(run.sha === revision && run.result === result && text(run.output));
  }
}

function ownerComments(comments,owner) {
  assert(Number.isSafeInteger(owner.id) && owner.type === "User" && text(owner.login));
  return comments.filter(c => c.user?.id === owner.id &&
    c.user.type === "User" && c.user.login === owner.login).map(c=>c.body.trim());
}

async function decide({trusted,pr,mergeBaseSha,models,ancestor}) {
  const records = trusted.filter(body => body.startsWith(marker));
  assert(records.length === 1 && records[0].startsWith(marker+"\n"));
  const rec = JSON.parse(records[0].slice(marker.length));
  const head = pr.head.sha;
  assert(sha(head) && sha(mergeBaseSha) && rec.pr === pr.number &&
    rec.head_sha === head && rec.base_sha === mergeBaseSha);
  assert(typeof rec.evidence_id === "string" && /^[0-9a-f]{16,64}$/.test(rec.evidence_id));
  const common = ["pr","head_sha","base_sha","route","evidence_id"];
  if (rec.route === "HUMAN") {
    // A marker alone cannot reclassify an agent contribution.
    assert(fields(rec,common) && trusted.includes("<!-- human-pr-ok "+head+" -->"));
    assert(!/^Built-by:/im.test(pr.body || ""));
    return "Owner confirmed human contribution";
  }
  const agent = [...common,"author_model","author_effort","round","reviews"];
  assert(matchesAttribution(pr,rec.author_model));
  const author = family(models,rec.author_model,rec.author_effort);
  assert(Number.isInteger(rec.round) && rec.round >= 1 && rec.round <= 3);
  if (rec.route === "BUILDER_FIXED") {
    assert(fields(rec,[...agent,"rounds","correction"]));
    await corrections(rec,models,ancestor);
  } else {
    assert(rec.route === "APPROVE" && fields(rec,agent));
  }
  independent(models,author,rec.reviews);
  return rec.route === "BUILDER_FIXED" ? "Verified corrections and two independent approvals" :
    "Verified two independent approvals";
}

async function consume({github,context,core,models}) {
  const repo = context.repo;
  const {payload,eventName} = context;
  const owner = payload.repository.owner;
  const {pulls,repos,issues} = github.rest;
  const list = (fn,args) => github.paginate(fn,{...repo,per_page:100,...args});
  let numbers,triggerHead;
  if (eventName === "issue_comment" && payload.issue?.pull_request) {
    if (payload.comment?.user?.id !== owner.id) return;
    numbers = [payload.issue.number];
  } else if (eventName === "workflow_run" && payload.workflow_run?.event === "pull_request") {
    const run = payload.workflow_run;
    triggerHead = run.head_sha;
    assert(sha(triggerHead));
    // Fork runs can omit pull_requests. Resolve the current PR through GitHub.
    const matches = run.pull_requests?.length ? run.pull_requests :
      (await list(pulls.list,{state:"open"})).filter(pr=>pr.head.sha === triggerHead);
    numbers = matches.map(pr => pr.number);
  } else return;

  for (const number of new Set(numbers)) {
    assert(Number.isSafeInteger(number) && number > 0);
    const get = async () => (await pulls.get({...repo,pull_number:number})).data;
    const pr = await get();
    const head = pr.head.sha;
    if (pr.state !== "open" || (triggerHead && head !== triggerHead)) continue;
    const compare = async (from,to) => (await repos.compareCommitsWithBasehead({
      ...repo,basehead:from+"..."+to
    })).data.merge_base_commit?.sha;
    let description="Missing or invalid owner evidence", state="failure";
    let mergeBaseSha;
    try {
      mergeBaseSha = await compare(pr.base.sha,head);
      const readOwner = async () => ownerComments(
        await list(issues.listComments,{issue_number:number}),owner);
      const trusted = await readOwner();
      description = await decide({trusted,pr,mergeBaseSha,models,
        ancestor:async (a,b) => await compare(a,b) === a});
      // Do not reuse a withdrawn receipt after ancestry checks or pagination.
      assert(JSON.stringify(trusted) === JSON.stringify(await readOwner()));
      const live = await get();
      assert(live.state === "open" && live.head.sha === head && live.base.sha === pr.base.sha &&
        live.body === pr.body);
      state = "success";
    } catch {
      description = "Missing, stale or invalid owner evidence";
      core.setFailed(description);
    }
    await repos.createCommitStatus({...repo,sha:head,context:"review-bound",state,description,
      target_url:"https://github.com/"+repo.owner+"/"+repo.repo+"/actions/runs/"+context.runId+
        "#pr-"+number+"-"+(mergeBaseSha || "unknown")});
  }
}

module.exports = {consume,family,matchesAttribution};
