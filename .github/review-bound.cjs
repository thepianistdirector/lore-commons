// SPDX-License-Identifier: AGPL-3.0-only
"use strict";
// Only the default-branch workflow loads this file. PR metadata cannot grant a vote.
const {createHash} = require("node:crypto");
const digest = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const hash = body => createHash("sha256").update((body || "").trim()).digest("hex");
const astra = "gpt-6.3-astra", opus = "claude-opus-5-5";
const missing = "Need two independent cross-family approvals";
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
function declaration(pr,models,owner) {
  const lines = (pr.body || "").split(/\r?\n/);
  const read = label => lines.filter(line => line.trimStart().toLowerCase().startsWith(label.toLowerCase()));
  const names = read("Built-by:"), efforts = read("Built-by-effort:");
  assert(Number.isSafeInteger(pr.user?.id) && pr.user.id > 0 && pr.user.type === "User");
  if (!names.length && !efforts.length) {
    assert(pr.user.id !== owner.id);
    return {model:"external",provider:"external"};
  }
  assert(names.length === 1 && efforts.length === 1);
  const model = names[0].slice("Built-by: ".length);
  const effort = efforts[0].slice("Built-by-effort: ".length);
  assert(names[0] === "Built-by: "+model && efforts[0] === "Built-by-effort: "+effort);
  return {model,effort,provider:family(models,model,effort)};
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
    assert(round.author_model === rec.author_model && round.author_effort === rec.author_effort);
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

const evidenceMarker = body => typeof body === "string" && /^<!--\s*(review-bound|human-pr-ok)/i.test(body.trim());

function ownerComments(comments,owner) {
  assert(Number.isSafeInteger(owner.id) && owner.type === "User" && text(owner.login));
  const originals = comments.filter(c => c.user?.id === owner.id &&
    c.user.type === "User" && c.user.login === owner.login);
  assert(originals.every(c => typeof c.body === "string"));
  const records = originals.filter(c => evidenceMarker(c.body));
  let prior = 0, time = 0;
  for (const c of records) {
    assert(Number.isSafeInteger(c.id) && c.id > prior && text(c.created_at) &&
      c.created_at === c.updated_at && Date.parse(c.created_at) >= time);
    time = Date.parse(c.created_at);
    prior = c.id;
  }
  return records.map(c=>({id:c.id,body:c.body.trim(),created:c.created_at}));
}

// GitHub omits deleted comments from listComments. The timeline tells us when
// a comment disappeared, but not its contents. An owner or unknown deletion
// can only invalidate evidence, never identify a reviewer or grant a vote.
async function lastDeletion(github,repo,number,owner) {
  const query = `query($owner:String!, $repo:String!, $number:Int!, $cursor:String) {
    repository(owner:$owner, name:$repo) {
      pullRequest(number:$number) {
        timelineItems(first:100, after:$cursor, itemTypes:[COMMENT_DELETED_EVENT]) {
          nodes { ... on CommentDeletedEvent {
            createdAt deletedCommentAuthor { __typename ... on User { databaseId } }
          } }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }`;
  let cursor=null, newest=0;
  const seen = new Set();
  for (;;) {
    const result=await github.graphql(query,{...repo,number,cursor});
    const {nodes,pageInfo}=result.repository.pullRequest.timelineItems;
    assert(Array.isArray(nodes) && typeof pageInfo.hasNextPage === "boolean");
    for (const {createdAt,deletedCommentAuthor:author} of nodes) {
      const time=Date.parse(createdAt);
      assert(text(createdAt) && Number.isFinite(time));
      if (!Number.isSafeInteger(author?.databaseId) || author.databaseId === owner.id)
        newest=Math.max(newest,time);
    }
    if (!pageInfo.hasNextPage) return newest;
    cursor=pageInfo.endCursor;
    assert(text(cursor) && !seen.has(cursor));
    seen.add(cursor);
  }
}

// A deletion can reach the workflow before the timeline reflects it. Save a
// denial-only checkpoint in the existing failure status. An edit that erases
// the review marker has the same effect as deleting the comment.
function removedRecord(context,owner) {
  const {action,comment,changes}=context.payload;
  if (context.eventName!=="issue_comment" || comment?.user?.id!==owner.id) return 0;
  if ((action==="deleted" && evidenceMarker(comment.body)) ||
      (action==="edited" && evidenceMarker(changes?.body?.from))) {
    assert(Number.isSafeInteger(comment.id) && comment.id>0);
    return comment.id;
  }
  return 0;
}

function checkpoint(number,removed,comments) {
  if (removed) return ` [pr-${number} ${removed} removed]`;
  if (!comments?.length) return "";
  // A missing objection in the middle also changes the prefix digest.
  return ` [pr-${number} ${comments.at(-1).id} ${hash(JSON.stringify(comments))}]`;
}

async function withdrawalFloor(github,repo,number,head,owner,comments,removed) {
  const statuses=await github.paginate(github.rest.repos.listCommitStatusesForRef,
    {...repo,ref:head,per_page:100});
  assert(Array.isArray(statuses));
  let floor=removed;
  for (const s of statuses) {
    if (s.context!=="review-bound" || s.state!=="failure" ||
        s.creator?.login!=="github-actions[bot]") continue;
    const stamp=/\[pr-(\d+) (\d+) (removed|[a-f0-9]{64})\]$/.exec(s.description);
    if (!stamp) {
      assert(!s.description?.includes("[pr-"+number+" "));
      continue;
    }
    if (stamp[1]!==String(number)) continue;
    const id=Number(stamp[2]);
    assert(Number.isSafeInteger(id) && id>0);
    if (id>floor && (stamp[3]==="removed" ||
        hash(JSON.stringify(comments.filter(c=>c.id<=id)))!==stamp[3])) floor=id;
  }
  const deletedAt=await lastDeletion(github,repo,number,owner);
  for (const c of comments) {
    if (Date.parse(c.created)<=deletedAt) floor=Math.max(floor,c.id);
  }
  return floor;
}

async function currentReceipt({trusted,pr,mergeBaseSha,models,ancestor,authorInfo,target}) {
  const records = trusted.filter(body => body.startsWith(marker));
  assert(records.length === 1 && records[0].startsWith(marker+"\n"));
  const rec = JSON.parse(records[0].slice(marker.length));
  const head = pr.head.sha;
  assert(sha(head) && sha(mergeBaseSha) && rec.pr === pr.number &&
    rec.head_sha === head && rec.base_sha === mergeBaseSha);
  assert(typeof rec.evidence_id === "string" && /^[0-9a-f]{16,64}$/.test(rec.evidence_id));
  assert(rec.target_sha === target && rec.pr_body_sha256 === hash(pr.body));
  const common = ["pr","head_sha","base_sha","route","evidence_id","target_sha","pr_body_sha256"];
  if (rec.route === "HUMAN") {
    // A marker alone cannot reclassify an agent contribution.
    assert(fields(rec,common) && trusted.includes("<!-- human-pr-ok "+head+" -->"));
    assert(authorInfo.model === "external");
    return "Owner confirmed human contribution";
  }
  const agent = [...common,"author_model","author_effort","round","reviews"];
  assert(authorInfo.model === rec.author_model && authorInfo.effort === rec.author_effort);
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

// Build Commons v1 records are separate, immutable owner comments. Never mix
// formats or discard an intervening record while resolving a grouped history.
function parseRecord({id,body}) {
  const match = /^<!-- review-bound v1 -->\r?\n```json\r?\n([\s\S]*?)\r?\n```$/.exec(body);
  assert(match);
  const row = JSON.parse(match[1]);
  assert(object(row));
  return {id,row};
}

function bound(row, b, revision=b.head, base=b.mergeBaseSha) {
  return row.head_sha === revision && row.base_sha === base &&
    row.author_model === b.authorInfo.model && row.author_effort === b.authorInfo.effort &&
    Number.isInteger(row.round) && row.round >= 1 && row.round <= 3 &&
    row.pr_body_sha256 === hash(b.pr.body) &&
    (row.target_sha === undefined || row.target_sha === b.target);
}

// An earlier ordinary round can establish that history is well formed. It
// never supplies a vote or authorizes an audit for malformed current evidence.
function priorRound(row,models) {
  assert(sha(row.base_sha) && digest(row.pr_body_sha256) &&
    (row.target_sha===undefined || sha(row.target_sha)) &&
    Number.isInteger(row.round) && row.round>=1 && row.round<=3);
  const reviewer=family(models,row.reviewer_model,row.effort);
  if (row.author_model==="external") assert(row.author_effort===undefined);
  else {
    const author=family(models,row.author_model,row.author_effort);
    if (row.verdict==="APPROVE") assert(author!==reviewer);
  }
  const positive=["APPROVE","CLEAR"].includes(row.verdict);
  assert(positive || ["CHANGES","NEEDS_EVIDENCE","FINDINGS","REVOKED"].includes(row.verdict));
  const findings=row.findings===undefined ? [] : row.findings;
  assert(Array.isArray(findings) && findings.every(text) &&
    (row.verdict==="REVOKED" || (findings.length===0)===positive));
}

function ordinary(records,b) {
  const votes = new Set();
  let current=false;
  for (const {id,row} of records) {
    assert(sha(row.head_sha) && !row.kind && !row.mode && row.verdict !== "BUILDER_FIXED");
    if (row.head_sha !== b.head) continue;
    current=true;
    // Reject unknown identities and withdrawals even when effort is missing.
    const provider = family(b.models,row.reviewer_model,row.effort);
    assert(provider !== b.authorInfo.provider);
    if (id>b.floor && bound(row,b) && row.verdict === "APPROVE" &&
        (row.findings === undefined || (Array.isArray(row.findings) && !row.findings.length)))
      votes.add(provider);
    else votes.delete(provider);
  }
  if (!current) {
    for (const {row} of records) priorRound(row,b.models);
    return missing;
  }
  assert(votes.size >= 2);
  return "Verified two independent approvals";
}

// The repository is public. Read only this public GitHub run without expanding
// the workflow token's permissions or sending credentials to any endpoint.
async function readPublicRun(repo,id,request) {
  assert(repo.owner === "thepianistdirector" && repo.repo === "lore-commons");
  const response = await request("https://api.github.com/repos/thepianistdirector/lore-commons/actions/runs/"+id,
    {redirect:"error",signal:AbortSignal.timeout(15000)});
  assert(response.ok);
  return response.json();
}

async function verifyCorrection(final,b,findings,parent) {
  assert(final.reviewed_parent === parent && final.round === 3 && text(final.checks) &&
    Number.isSafeInteger(final.check_run_id) && final.check_run_id > 0);
  assert(findings.size && Array.isArray(final.fixes));
  for (const fix of final.fixes) {
    assert(fields(fix,["id","finding","correction","test","before","after"]) &&
      findings.delete(fix.id) && text(fix.finding) && text(fix.correction) && text(fix.test) &&
      text(fix.before) && text(fix.after) && /^FAIL\s+\S/.test(fix.before) && /^PASS\s+\S/.test(fix.after) &&
      fix.before.slice(4).trim() !== fix.after.slice(4).trim());
  }
  assert(!findings.size);
  const {data:commit} = await b.repos.getCommit({...b.repo,ref:b.head});
  assert(commit.sha === b.head && commit.parents.length === 1 && commit.parents[0].sha === parent);
  const run = await readPublicRun(b.repo,final.check_run_id,b.request);
  assert(run.id === final.check_run_id && run.path === ".github/workflows/ci.yml" &&
    run.event === "pull_request" && run.status === "completed" && run.conclusion === "success" &&
    run.repository?.full_name === b.project && run.head_repository?.full_name === b.project &&
    run.head_sha === b.head && run.pull_requests.some(p => p.number === b.pr.number &&
      p.head?.sha === b.head));
}

// The shared source hashes identify whole rounds. These earlier reviewed
// revisions from the verified #21 history can only narrow that archive.
const earlier21 = [
  "146662a7f48566b0b2426f845cd03dfaacc3e79b",
  "e54337f4ff849f17fc69a595023798ecbc6964e5"
];

async function grouped(records,b) {
  const {pr,archive,authorInfo,project,models} = b;
  const pin = archive?.pulls?.[pr.number];
  const final = records.at(-1).row;
  assert(pr.number !== 32 && pr.user.id === b.owner.id && pr.head.repo?.full_name === project &&
    archive?.repository === project && pin && pin.candidate === b.head && pin.base === b.mergeBaseSha &&
    pin.opus === "APPROVE" && pin.round === final.round && digest(pin.digest) &&
    authorInfo.model === astra && authorInfo.provider === "openai" &&
    final.repo === project && final.pull_number === pr.number && final.target_sha === b.target &&
    final.mode === "neon-quota-outage" && final.reviewer_model === undefined && bound(final,b) &&
    final.evidence_sha256 === pin.digest && digest(archive.quotaEvidence) &&
    archive.quotaEvidence !== pin.digest && final.quota_evidence_sha256 === archive.quotaEvidence);
  const fixed = final.kind === "builder_correction" && final.verdict === "BUILDER_FIXED";
  const steps = fixed ? final.rounds : [final];
  if (fixed) assert(pin.reviewed !== b.head && pin.astra === "FINDINGS" && final.round === 3);
  else assert(final.kind === "grouped_review" && final.verdict === "RECORDED" &&
    pin.reviewed === b.head && pin.astra === "CLEAR");
  assert(Array.isArray(steps) && steps.length === (fixed ? 3 : 1));
  // Only the referenced sequence and its final attestation may be present.
  // An extra objection anywhere, including between the pair, invalidates it.
  assert(records.length === 2*steps.length+1);
  const findings = new Set(), sources = new Set([pin.digest,archive.quotaEvidence]);
  let previous;
  for (const [i,step] of steps.entries()) {
    const last = i === steps.length-1;
    assert(step.round === (fixed ? i+1 : pin.round) && sha(step.head_sha) &&
      step.head_sha !== step.base_sha && step.base_sha === pin.base &&
      (!fixed || step.head_sha !== b.head) && (!last || step.head_sha === pin.reviewed));
    if (pr.number === 21 && !last) {
      assert(step.head_sha === earlier21[i] && records[2*i].row.verdict === "CHANGES" &&
        records[2*i+1].row.verdict === "FINDINGS");
    }
    assert(await b.compare(b.target,step.head_sha) === step.base_sha);
    if (previous && previous !== step.head_sha) assert(await b.ancestor(previous,step.head_sha));
    previous = step.head_sha;
    for (const [slot,key] of ["opus","astra"].entries()) {
      const {id,row} = records[2*i+slot];
      const technical = slot === 0;
      assert(id === (technical ? step.technical : step.supplementary) &&
        row.round === step.round && bound(row,b,step.head_sha,step.base_sha) &&
        row.reviewer_model === (technical ? opus : astra) &&
        family(models,row.reviewer_model,row.effort) === (technical ? "anthropic" : "openai") &&
        digest(row.review_id) && archive.sources?.[step.round]?.[key] === row.review_id &&
        !sources.has(row.review_id) && (!fixed || row.evidence_sha256 === undefined ||
          row.evidence_sha256 === pin.digest));
      sources.add(row.review_id);
      if (!fixed) assert(row.evidence_sha256 === pin.digest);
      if (last) assert(row.verdict === pin[key]);
      const positive = row.verdict === (technical ? "APPROVE" : "CLEAR");
      assert(positive || (technical ? ["CHANGES","NEEDS_EVIDENCE"].includes(row.verdict) :
        row.verdict === "FINDINGS"));
      assert(Array.isArray(row.findings) && row.findings.every(text) &&
        new Set(row.findings).size === row.findings.length && (row.findings.length === 0) === positive);
      for (const finding of row.findings) findings.add(finding);
    }
  }
  if (fixed) await verifyCorrection(final,b,findings,previous);
  return fixed ? "Verified archived correction, parent and CI" :
    "Verified archived Opus approval and supplemental Astra clearance";
}

async function decide(comments,b) {
  const trusted = comments.filter(c=>c.id>b.floor).map(c=>c.body);
  const records = comments.filter(c=>!c.body.startsWith("<!-- human-pr-ok "));
  if (records.some(c=>c.body.startsWith(marker))) {
    assert(records.length === 1 && records[0].id>b.floor);
    return currentReceipt({...b,trusted});
  }
  if (b.authorInfo.model === "external")
    assert(trusted.includes("<!-- human-pr-ok "+b.head+" -->"));
  const rows = records.map(parseRecord);
  if (rows.some(({row})=>row.mode || row.kind)) {
    assert(rows.every(r=>r.id>b.floor));
    return grouped(rows,b);
  }
  return ordinary(rows,b);
}

async function consume({github,context,core,models,groupedReviews,request=fetch}) {
  const {repo,payload,eventName,sha:trusted} = context;
  const {owner,default_branch:main} = payload.repository;
  const project = repo.owner+"/"+repo.repo;
  const {pulls,repos,issues} = github.rest;
  const list = (fn,args) => github.paginate(fn,{...repo,per_page:100,...args});
  const matching = async head => (await list(pulls.list,{state:"open"})).filter(p=>p.head.sha===head);
  let number,trigger;
  if (eventName === "issue_comment" && payload.issue?.pull_request) {
    number = payload.issue.number;
  } else if (eventName === "workflow_run" && payload.workflow_run?.event === "pull_request") {
    trigger = payload.workflow_run.head_sha;
    assert(sha(trigger));
    number = (await matching(trigger))[0]?.number;
    if (!number) return;
  } else return;

  assert(Number.isSafeInteger(number) && number > 0);
  const get = async () => (await pulls.get({...repo,pull_number:number})).data;
  const pr = await get(), head = pr.head.sha;
  if (pr.state !== "open" || pr.merged || !sha(head) || (trigger && head !== trigger)) return;
  const branch = async name => (await repos.getBranch({...repo,branch:name})).data.commit.sha;
  const compare = async (from,to) => (await repos.compareCommitsWithBasehead({
    ...repo,basehead:from+"..."+to
  })).data.merge_base_commit?.sha;
  const readOwner = async () => ownerComments(await list(issues.listComments,{issue_number:number}),owner);
  const invalid = "Missing, stale or invalid owner evidence";
  let description=invalid, target, mergeBaseSha, passed=false;
  let removed=0, comments;
  try {
    removed=removedRecord(context,owner);
    assert(sha(trusted) && owner.login === repo.owner && pr.number === number &&
      pr.base.repo.full_name === project && await branch(main) === trusted);
    target = await branch(pr.base.ref);
    assert(sha(target));
    mergeBaseSha = await compare(target,head);
    assert(sha(mergeBaseSha));
    comments = await readOwner();
    const readFloor=()=>withdrawalFloor(github,repo,number,head,owner,comments,removed);
    const floor=await readFloor();
    const result = await decide(comments,{pr,head,repo,project,owner,models,floor,archive:groupedReviews,
      authorInfo:declaration(pr,models,owner),mergeBaseSha,target,compare,repos,request,
      ancestor:async (a,b)=>await compare(a,b)===a});
    const candidates = await matching(head);
    assert(candidates.length === 1 && candidates[0].number === number);
    assert(await branch(main) === trusted && await branch(pr.base.ref) === target &&
      floor === await readFloor() && JSON.stringify(comments) === JSON.stringify(await readOwner()));
    assert(text(result));
    description = result;
    passed = result !== missing;
  } catch {
    description = invalid;
  }
  const live = await get();
  if (live.state !== "open" || live.merged || live.head.sha !== head) return;
  if (live.body !== pr.body || live.base.ref !== pr.base.ref || live.base.sha !== pr.base.sha ||
      live.user?.id !== pr.user?.id || live.base.repo?.full_name !== project) {
    passed = false;
    description = invalid;
  }
  if (description===invalid) description+=checkpoint(number,removed,comments);
  const state = passed ? "success" : "failure";
  await repos.createCommitStatus({...repo,sha:head,context:"review-bound",state,description,
    target_url:"https://github.com/"+project+"/actions/runs/"+context.runId+
      "#pr-"+number+"-"+mergeBaseSha+"-"+target+"-"+hash(pr.body)});
  if (state === "failure") core.setFailed(description);
}

module.exports = {consume,family,declaration,hash,missing};
