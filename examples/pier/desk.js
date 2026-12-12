// SPDX-License-Identifier: AGPL-3.0-only
"use strict";

const snapshot = async () => Evidence.open(await Reader.pack(book));
let pendingProposal, undoDraft;

function resetDesk(example) {
  pendingProposal = undoDraft = null;
  $("undo").hidden = $("matches").hidden = true;
  $("query").value = "";
  $("results").replaceChildren();
  $("collection").textContent = example ? "Alder Pier  /  Evidence notebook" : "Local notebook  /  Two sources";
  $("title").textContent = example ? "Did the gate open at nine?" : "Where did that claim come from?";
}

function compareEditions(source, anchor) {
  const panel = $("compare");
  panel.replaceChildren();
  panel.hidden = source.versions.length < 2;
  if (panel.hidden) return;
  const newest = source.versions.length - 1;
  const earlier = anchor.version === newest ? source.history.findLast(
    entry => entry.anchor.version < newest)?.anchor : anchor;
  if (!earlier) return;
  const old = append(panel, "div", "");
  const next = append(panel, "div", "");
  append(old, "strong", "Earlier citation · v" + (earlier.version + 1));
  append(old, "q", earlier.quote);
  const rows = Reader.lines(source.versions[newest].text);
  const line = anchor.version === newest ? anchor.line : earlier.line;
  append(next, "strong", "Latest · v" + (newest + 1) + " · L" + line);
  append(next, "q", rows[line-1] || "No text at this line");
  if (anchor.version === newest) return;
  const matches = rows.flatMap((row, i) => row === earlier.quote ? [i+1] : []);
  const hint = !matches.length ? "No exact match. Review the wording."
    : matches.length > 1 ? "Repeated passage. Check each occurrence."
    : "Exact wording on line " + matches[0] + ". Check its context.";
  append(panel, "small", hint);
}

$("find").onsubmit = async event => {
  event.preventDefault();
  if (!$("revision").hidden) return;
  await run(async () => {
    const api = await snapshot();
    const hits = api.call("library.search", {query: $("query").value});
    $("matches").hidden = false;
    $("results").replaceChildren();
    if (!hits.length) append($("results"), "p", "No matching passage in either account.");
    for (const hit of hits) {
      const {source, edition, line} = hit.location;
      const row = append($("results"), "button", hit.name + " · v" + edition + " · L" + line);
      append(row, "span", hit.quote);
      row.onclick = () => {
        $("matches").hidden = true;
        view(source-1, true, false, hit.location);
        $("message").textContent = "Showing a search result. The citation is unchanged.";
      };
    }
    if (hits.length === 50) append($("results"), "small", "First 50 results. Refine your search for more.");
  });
  if (!$("matches").hidden) ($("results").querySelector("button") || $("dismiss")).focus();
};
$("dismiss").onclick = () => {
  $("matches").hidden = true;
  $("query").focus();
};

// Keep common text visible and highlight the minimal contiguous replacement.
function showDiff(before, after) {
  const left = Array.from(before), right = Array.from(after);
  let i = 0, a = left.length, b = right.length;
  while (i < Math.min(a, b) && left[i] === right[i]) i++;
  while (a > i && b > i && left[a-1] === right[b-1]) { a--; b--; }
  for (const [target, text, end, tag] of [["before", left, a, "del"], ["after", right, b, "ins"]]) {
    const box = $(target);
    box.textContent = text.slice(0,i).join("");
    append(box, tag, text.slice(i,end).join(""));
    box.append(document.createTextNode(text.slice(end).join("")));
  }
}

function present(api, label, proposal) {
  // Only a call without a proposal requests an ordinary check. Every JSON
  // value supplied by an import, including null, must pass review first.
  const result = proposal === undefined ? api.call("claim.challenge") : api.review(proposal);
  pendingProposal = proposal;
  $("review-error").textContent = "";
  $("response").hidden = true;
  $("response-body").textContent = "";
  $("origin").textContent = label;
  $("warnings").replaceChildren();
  $("accounts").replaceChildren();
  result.warnings.forEach(warning => append($("warnings"), "p", warning));
  for (const {anchor, status} of result.accounts) {
    const card = append($("accounts"), "div", "");
    append(card, "strong", "[" + anchor.source + "] v" + (anchor.version + 1) + " · L" + anchor.line);
    append(card, "q", anchor.quote);
    append(card, "small", status);
  }
  $("exercise").hidden = !!proposal || $("intro").hidden ||
    book.sources.some((s,i) => s.versions.length !== 1 || Reader.resolve(s).line !== sample[i].line);
  $("assist").hidden = !!proposal;
  $("assist").querySelector("details").open = false;
  $("changes").hidden = !proposal;
  if (proposal) showDiff(result.before, result.after);
  if (!$("review").open) $("review").showModal();
}

$("challenge").onclick = () => run(async () => present(await snapshot(), "Local time check · No model"));
$("bad").onclick = async () => {
  try {
    const api = await snapshot();
    if (!$("review").open) return;
    const proposal = api.call("note.propose", {text: "The east gate opened at 09:00 [1]."});
    present(api, "Deliberately flawed example · Review before accepting", proposal);
    $("reject").focus();
  } catch (error) {
    $("review-error").textContent = error.message;
  }
};
$("import-proposal").onclick = () => $("proposal").click();
$("proposal").onchange = () => run(async () => {
  const file = $("proposal").files[0];
  $("proposal").value = "";
  const candidate = Reader.parsePacket(await readFile(file, 65536));
  present(await snapshot(), "Returned proposal · Unverified author", candidate);
});
$("exit-review").onclick = () => $("review").close();
let generation;
function stopAssistant() {
  generation?.abort();
  generation = null;
  $("bad").disabled = $("excerpt").disabled = $("generate").disabled = false;
  $("thinking").textContent = "";
}
$("review").onclose = () => {
  if (!$("review").open) {
    stopAssistant();
    pendingProposal = null;
  }
};
$("excerpt").onclick = async () => {
  try {
    const api = await snapshot();
    if (!$("review").open) return;
    present(api, "Exact excerpts · No model", api.call("note.excerpt"));
    $("reject").focus();
  } catch {
    $("review-error").textContent = "These passages do not fit a two-citation draft. Write your own summary.";
  }
};
$("generate").onclick = async () => {
  const request = new AbortController();
  generation = request;
  const timeout = setTimeout(() => request.abort(), 30000);
  $("bad").disabled = $("excerpt").disabled = $("generate").disabled = true;
  $("thinking").textContent = "Waiting for the local model. Close to cancel.";
  $("review-error").textContent = "";
  try {
    const api = await snapshot();
    const proposal = await Assistant.suggest(api, globalThis.LanguageModel, request.signal);
    if (generation !== request || !$("review").open) return;
    present(api, "On-device AI · Check both citations and the conclusion", proposal);
    $("reject").focus();
  } catch {
    if (generation === request && $("review").open)
      $("review-error").textContent = "No usable local draft. The model may be unavailable or its output failed checks. Try quoting both passages.";
  } finally {
    clearTimeout(timeout);
    if (generation === request) stopAssistant();
  }
};
$("reject").onclick = () => {
  $("review").close();
  $("message").textContent = "Draft rejected. Your note and citations are unchanged.";
  $("note").focus();
};
$("accept").onclick = async () => {
  const offered = pendingProposal;
  try {
    const api = await snapshot();
    if (!$("review").open || pendingProposal !== offered) return;
    // Recheck the complete snapshot at the point of human acceptance.
    const {before, after} = api.review(offered);
    Reader.setNote(book, after);
    undoDraft = {before, after};
    $("note").value = after;
    $("undo").hidden = false;
    $("review").close();
    $("note").focus();
    $("message").textContent = "Draft accepted. The previous note is available until you replace this notebook or accept another draft.";
  } catch (error) {
    $("review-error").textContent = error.message;
  }
};
function offerEarlierText(reason) {
  $("message").textContent = reason + " Copy the earlier text below if needed.";
  const copy = append($("message"), "textarea", "");
  copy.setAttribute("aria-label", "Earlier text");
  copy.readOnly = true;
  copy.value = undoDraft.before;
  copy.focus();
}

$("undo").onclick = () => {
  if (!undoDraft) return;
  if (book.note !== undoDraft.after) {
    offerEarlierText("You edited this note. Your later changes are protected.");
    return;
  }
  try {
    Reader.setNote(book, undoDraft.before);
  } catch (error) {
    offerEarlierText(error.message + " Your current note and editions are unchanged.");
    return;
  }
  $("note").value = undoDraft.before;
  undoDraft = null;
  $("undo").hidden = true;
  $("message").textContent = "Earlier note restored. Citations are unchanged.";
  $("note").focus();
};

function selection() {
  return {first: $("include-first").checked, second: $("include-second").checked,
    note: $("include-note").checked};
}

function previewSelection() {
  const choices = selection();
  const summary = $("selection-summary");
  summary.replaceChildren();
  book.sources.forEach((source, i) => {
    const included = i === 0 ? choices.first : choices.second;
    append(summary, "p", "[" + source.id + "] " + (included
      ? "Name, full text of all " + source.versions.length + " edition(s), quotes and decision history"
      : "Withheld · pinned SHA-256 only"));
  });
  append(summary, "p", choices.note ? "Complete note included" : "Note withheld");
  $("selection-note").hidden = !choices.note;
  $("selection-note").textContent = choices.note ? book.note : "";
  $("permission").checked = false;
  $("download-selection").disabled = true;
}

$("share").onclick = () => {
  $("select-files").reset();
  for (const [i,key] of ["first", "second"].entries()) {
    $("label-" + key).textContent = book.sources[i].name;
    $("include-" + key).onchange = previewSelection;
  }
  $("include-note").onchange = previewSelection;
  previewSelection();
  $("sharing").showModal();
};
$("permission").onchange = () => { $("download-selection").disabled = !$("permission").checked; };
$("cancel-selection").onclick = () => $("sharing").close();
$("select-files").onsubmit = async event => {
  event.preventDefault();
  if (!$("permission").checked) return;
  const flags = selection();
  try {
    const data = await Exchange.select(book, flags);
    if (!$("sharing").open || !$("permission").checked ||
        JSON.stringify(flags) !== JSON.stringify(selection())) return;
    downloadJSON("pier-exchange.json", data);
    $("sharing").close();
    $("message").textContent = "Reading copy prepared. Use archive.py to verify it. Keep a full notebook for editing.";
  } catch {
    $("share-error").textContent = "Copy could not be prepared. Review the selected files.";
  }
};

$("open-reply").onclick = () => $("reply").click();
$("reply").onchange = () => run(async () => {
  const file = $("reply").files[0];
  $("reply").value = "";
  const reply = await Exchange.review(book, await readFile(file, 65536));
  present(await snapshot(), "Response to a matching selection · Unverified author");
  $("exercise").hidden = $("assist").hidden = true;
  $("response").hidden = false;
  $("response-note").textContent = book.note;
  $("response-by").textContent = reply.by + " · " + reply.position;
  $("response-body").textContent = reply.text;
  $("response-body").lang = reply.language;
  const parts = ["first","second","note"].map((key,i) =>
    (i < 2 ? "[" + (i+1) + "]" : "Note") + (reply.included[key] ? " included" : " withheld"));
  $("response-scope").textContent = "Shared with the reader · " + parts.join(" · ");
});
