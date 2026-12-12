// SPDX-License-Identifier: AGPL-3.0-only
"use strict";

const $ = id => document.getElementById(id);
const sample = [
  { name: "Visitor notice", line: 7, text: `# Alder Pier · Visitor notice

Saturday, 14 June. North steps closed for painting.

## East gate

The east gate opens at 09:00.

Use the ramp for step-free access.
` },
  { name: "Steward log", line: 7, text: `# Alder Pier · Steward log

Saturday, 14 June. Shift began at 08:45.

## East gate

The east gate was still locked at 09:12.

The first visitor used the ramp at 09:20.
` }
];

let book, active, version, selected;
const current = () => book.sources[active];
const label = source => Reader.status(source);
const needsReview = source => ["Broken in latest", "Version changed"].includes(label(source));

function append(parent, tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  parent.append(node);
  return node;
}

function view(index, focus = true, latest = false, hit = null) {
  active = index;
  const source = current();
  const anchor = Reader.resolve(source);
  version = hit ? hit.edition - 1 : latest ? source.versions.length - 1 : anchor.version;
  // A new version never inherits the old selection.
  selected = hit ? hit.line : version === anchor.version ? anchor.line : null;
  $("find").querySelector("button").disabled = false;
  $("revision").hidden = true;
  $("edit").hidden = false;
  $("reading").hidden = false;
  $("cards").replaceChildren();
  book.sources.forEach((s, i) => {
    const a = Reader.resolve(s);
    const card = append($("cards"), "button", `[${s.id}] ${s.name} · v${a.version + 1} · L${a.line}`);
    card.setAttribute("aria-pressed", String(i === active));
    append(card, "q", a.quote);
    append(card, "span", label(s), needsReview(s) ? "state warning" : "state");
    card.onclick = () => view(i);
  });
  $("name").textContent = source.name;
  $("version").textContent = `Source ${source.id} · Version ${version + 1} of ${source.versions.length}`;
  const isLatest = version === source.versions.length - 1;
  $("latest").hidden = isLatest;
  $("keep").hidden = !needsReview(source);
  $("alert").replaceChildren();
  if (needsReview(source)) {
    append($("alert"), "p", label(source) === "Broken in latest"
      ? "The new version no longer matches the cited bytes. The original is preserved."
      : "The source changed. Check the surrounding text before deciding.", "warning");
  }
  compareEditions(source, anchor);
  $("tip").textContent = hit ? "Search result. Your saved citation has not changed." : isLatest
    ? "Select a line to cite it. Your note stays unchanged."
    : "This is the pinned passage. Show the latest version to choose another line.";
  $("passage").replaceChildren();
  Reader.lines(source.versions[version].text).forEach((text, i) => {
    if (!text.trim()) return;
    const line = append($("passage"), "button", "");
    append(line, "span", i + 1);
    line.append(document.createTextNode(text));
    line.dataset.line = i + 1;
    line.onclick = () => {
      if (!isLatest) return;
      selected = i + 1;
      selectLine();
    };
  });
  selectLine();
  $("history").replaceChildren();
  append($("history"), "small", "Displayed version · SHA-256");
  append($("history"), "code", source.versions[version].digest);
  for (const item of source.history) {
    const a = item.anchor;
    append($("history"), "p",
      `${item.at} · ${item.action} · reviewed v${item.reviewed + 1} · cited v${a.version + 1}, line ${a.line}, bytes [${a.start}, ${a.end})`);
    append($("history"), "q", a.quote);
    append($("history"), "code", a.digest);
  }
  const target = $("passage").querySelector('[aria-pressed="true"]') || $("passage").firstChild;
  $("passage").scrollTop = target.offsetTop - $("passage").firstChild.offsetTop - 100;
  if (focus) target.focus();
}

function selectLine() {
  for (const line of $("passage").children) {
    line.setAttribute("aria-pressed", String(Number(line.dataset.line) === selected));
  }
  const source = current();
  const a = Reader.resolve(source);
  $("cite").hidden = !selected || version !== source.versions.length - 1 ||
    (version === a.version && selected === a.line);
  $("cite").textContent = `Cite line ${selected}`;
}

function start(next, example = false) {
  book = next;
  resetDesk(example);
  $("note").value = book.note;
  $("intro").hidden = !example;
  $("workspace").hidden = false;
  view(0, false);
}

async function readFile(file, limit) {
  if (!file || file.size > limit) throw new Error("Choose a file within the size limit.");
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer());
}

// Keep async reads from racing another edit or changing an unrelated notebook.
async function run(action) {
  const output = $("files").open ? $("problem") : $("message");
  output.textContent = "";
  const area = $("files").open ? $("files") : document.body;
  const previous = document.activeElement;
  area.inert = true;
  try {
    await action();
  } catch (error) {
    output.textContent = error instanceof SyntaxError ? "Invalid notebook JSON." : error.message;
  } finally {
    area.inert = false;
    if (previous?.isConnected && previous !== document.body) previous.focus();
  }
}

$("note").oninput = () => {
  try {
    Reader.setNote(book, $("note").value);
  } catch (error) {
    $("note").value = book.note;
    $("message").textContent = error.message + " Your last edit was not saved.";
  }
};
$("edit").onclick = () => {
  const source = current();
  version = source.versions.length - 1;
  $("version").textContent = `Source ${source.id} · Version ${version + 1} of ${source.versions.length}`;
  for (const card of $("cards").children) card.disabled = true;
  $("matches").hidden = true;
  $("find").querySelector("button").disabled = true;
  $("draft").value = current().versions.at(-1).text;
  $("revision").hidden = false;
  $("reading").hidden = true;
  $("edit").hidden = true;
  $("draft").focus();
};
$("cancel").onclick = () => view(active);
$("save").onclick = async () => {
  await run(async () => {
    const original = current().versions.at(-1).text;
    const edited = $("draft").value;
    if (original.replace(/\r\n?/g, "\n") !== edited) await Reader.revise(current(), edited);
    view(active, false, true);
    $("message").textContent = label(current());
  });
  if ($("revision").hidden) $("passage").firstChild.focus();
  else $("draft").focus();
};
$("latest").onclick = () => view(active, true, true);
function commit(line) {
  Reader.decide(current(), line);
  $("message").textContent = "Decision recorded. Review your wording before export.";
  view(active, false);
}
async function confirmDecision(line) {
  await run(() => commit(line));
  $("passage").querySelector('[aria-pressed="true"]')?.focus();
}
$("cite").onclick = () => confirmDecision(selected);
$("keep").onclick = () => confirmDecision(null);
$("new").onclick = () => $("files").showModal();
$("close").onclick = () => $("files").close();
$("load").onclick = () => run(async () => {
  const sources = await Promise.all(["first", "second"].map(async id => {
    const file = $(id).files[0];
    const text = await readFile(file, 32768);
    return { text, name: file.name, line: Reader.lines(text).findIndex(s => s.trim()) + 1 };
  }));
  const next = await Reader.create(sources, "");
  if ($("files").open && confirm("Replace the current notebook? Unsaved work will be lost.")) {
    start(next);
    $("message").textContent = "Check both citations and write your conclusion.";
    $("files").close();
  }
});
$("open").onclick = () => $("packet").click();
$("packet").onchange = () => run(async () => {
  const file = $("packet").files[0];
  $("packet").value = "";
  const next = await Reader.unpack(await readFile(file, Reader.maxPacket));
  if (confirm("Replace the current notebook? Unsaved work will be lost.")) {
    start(next);
    $("message").textContent = "Notebook checked. All recorded passages match their saved versions.";
  }
});
function downloadJSON(name, text) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], {type: "application/json"}));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
$("export").onclick = () => run(async () => {
  downloadJSON("passage-notebook.json", await Reader.pack(book));
  $("message").textContent = "Export prepared. Open the JSON here to check the recorded passages.";
});
document.addEventListener("DOMContentLoaded", () => run(async () => start(await Reader.create(sample,
  "The posted opening time was 09:00 [1]. The steward found the gate locked at 09:12 [2]. The exact opening time is unknown."), true)));
