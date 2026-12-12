// SPDX-License-Identifier: AGPL-3.0-only
// A bounded two-source exercise. No network or filesystem dependencies.
const Reader = (() => {
  const utf8 = new TextEncoder();
  const byteCount = text => utf8.encode(text).length;
  const lines = text => text.split(/\r\n|\r|\n/);
  const maxPacket = 4 * 1024 * 1024;

  function check(ok, reason = "Invalid notebook or citation history.") {
    if (!ok) throw new Error(reason);
  }

  async function hash(text) {
    const result = await crypto.subtle.digest("SHA-256", utf8.encode(text));
    return Array.from(new Uint8Array(result), b => b.toString(16).padStart(2, "0")).join("");
  }

  function validateName(name) {
    check(typeof name === "string" && name.length > 0 && name.length <= 255 && name.isWellFormed(),
      "Use a valid source name of up to 255 UTF-16 code units.");
  }

  function validateText(text) {
    check(typeof text === "string" && text.trim() && !text.includes("\0") &&
      text.isWellFormed() && byteCount(text) <= 32768 && lines(text).length <= 1000,
      "Use nonempty UTF-8 text up to 32 KiB and 1,000 lines.");
  }

  function passage(source, version, line) {
    const snapshot = source.versions[version];
    check(snapshot && Number.isInteger(line) && line >= 1);
    const linesBefore = lines(snapshot.text);
    const quote = linesBefore[line - 1];
    check(quote?.trim(), "Choose a nonempty line.");
    // Scan the prefix once, preserving CRLF widths and multibyte offsets.
    let offset = 0;
    for (let row = 1; row < line; row++) {
      offset += linesBefore[row - 1].length;
      offset += snapshot.text.startsWith("\r\n", offset) ? 2 : 1;
    }
    const start = byteCount(snapshot.text.slice(0, offset));
    return { source: source.id, digest: snapshot.digest, version, line,
      start, end: start + byteCount(quote), quote };
  }

  function resolve(source) {
    const anchor = source.history.at(-1).anchor;
    const actual = passage(source, anchor.version, anchor.line);
    check(JSON.stringify(actual) === JSON.stringify(anchor));
    return actual;
  }

  function status(source) {
    const anchor = resolve(source);
    const latest = source.versions.length - 1;
    if (anchor.version === latest) return "Current";
    const last = source.history.at(-1);
    if (last.action === "keep" && last.reviewed === latest) return "Kept original";
    const text = source.versions[latest].text;
    const quote = lines(text)[anchor.line - 1];
    return quote === anchor.quote && passage(source, latest, anchor.line).start === anchor.start
      ? "Version changed" : "Broken in latest";
  }

  const owners = new WeakMap();
  const envelopeBytes = byteCount(JSON.stringify({sha256:"0".repeat(64),book:null})) - 4;
  function fits(json) {
    check(byteCount(json) + envelopeBytes <= maxPacket, "Notebook exceeds the 4 MiB example limit.");
  }

  function track(book) {
    for (const source of book.sources) owners.set(source, book);
    return book;
  }

  function append(source, key, item) {
    const book = owners.get(source);
    if (book) {
      const next = {...source, [key]: [...source[key], item]};
      fits(JSON.stringify({...book, sources: book.sources.map(s => s === source ? next : s)}));
    }
    source[key].push(item);
  }

  function setNote(book, note) {
    check(typeof note === "string" && note.isWellFormed() && note.length <= 8000);
    fits(JSON.stringify({...book, note}));
    book.note = note;
  }

  async function revise(source, text) {
    validateText(text);
    const digest = await hash(text);
    const prior = source.versions.findIndex(v => v.digest === digest);
    if (prior === source.versions.length - 1 && prior >= 0) return;
    check(prior < 0, "That version is already in the notebook. Choose a different revision.");
    check(source.versions.length < 10, "This exercise holds ten versions per document.");
    append(source, "versions", { text, digest });
  }

  function decide(source, line, at = new Date().toISOString()) {
    check(typeof at === "string" && /^[0-9]{4}-/.test(at) && !at.startsWith("0000-") &&
      Number.isFinite(Date.parse(at)) && new Date(at).toISOString() === at,
      "Use an exact UTC decision time with milliseconds.");
    const reviewed = source.versions.length - 1;
    const keep = line === null;
    check(source.history.length < 40, "This exercise holds forty decisions per document.");
    const anchor = keep ? resolve(source) : passage(source, reviewed, line);
    const action = keep ? "keep" : source.history.length ? "move" : "cite";
    append(source, "history", { action, reviewed, at, anchor });
  }

  async function create(files, note) {
    check(files.length === 2);
    const sources = await Promise.all(files.map(async ({ name, text, line }, i) => {
      validateName(name);
      const source = { id: i + 1, name, versions: [], history: [] };
      await revise(source, text);
      decide(source, line);
      return source;
    }));
    const book = { format: "pier-notebook/1", note, sources };
    setNote(book, note);
    return track(book);
  }

  async function pack(book) {
    const json = JSON.stringify(book);
    fits(json);
    const sha256 = await hash(json);
    return '{"sha256":"' + sha256 + '","book":' + json + '}';
  }

  // Native JSON parsers keep only the last duplicate key. Count the original
  // object members outside strings, then compare with the parsed object tree.
  // The exchange formats have unsigned integer fields only.
  function parsePacket(text) {
    let members = 0;
    const packet = JSON.parse(text, (_, value) => {
      if (value && typeof value === "object" && !Array.isArray(value))
        members += Object.keys(value).length;
      if (typeof value === "string") check(value.isWellFormed());
      return value;
    });
    let quoted = false;
    for (let i = 0; i < text.length; ++i) {
      const c = text[i];
      if (quoted && c === "\\") { i++; continue; }
      if (c === '"') quoted = !quoted;
      if (quoted) continue;
      if (c === ":") members--;
      if (c === "-" || c === "." || ((c === "e" || c === "E") && /[0-9]/.test(text[i-1])))
        throw new Error("Use unsigned integers for notebook positions.");
    }
    check(members === 0, "Duplicate JSON key.");
    return packet;
  }

  // Reconstruct every decision from exact snapshots. Never trust imported spans.
  async function unpack(text) {
    check(byteCount(text) <= maxPacket);
    const packet = parsePacket(text);
    check(Object.keys(packet).length === 2);
    const { sha256, book } = packet;
    check(book && Object.keys(book).length === 3);
    check(await hash(JSON.stringify(book)) === sha256, "Notebook checksum failed.");
    return validateBook(book);
  }

  async function validateBook(book) {
    check(book.format === "pier-notebook/1" && typeof book.note === "string" &&
      book.note.length <= 8000 && Array.isArray(book.sources) && book.sources.length === 2);
    for (const [i, original] of book.sources.entries()) {
      const { name, versions, history } = original;
      validateName(name);
      check(Array.isArray(versions) && versions.length > 0 && versions.length <= 10);
      check(Array.isArray(history) && history.length > 0 && history.length <= 40);
      const source = { id: i + 1, name, versions: [], history: [] };
      for (const [v, snapshot] of versions.entries()) {
        await revise(source, snapshot.text);
        for (const item of history.filter(h => h.reviewed === v)) {
          decide(source, item.action === "keep" ? null : item.anchor.line, item.at);
        }
        check(source.history.length > 0);
      }
      check(JSON.stringify(original) === JSON.stringify(source));
    }
    return track(book);
  }
  return { lines, validateBook, setNote, maxPacket, parsePacket, create, revise, resolve, status, decide, pack, unpack };
})();

if (typeof module !== "undefined") module.exports = Reader;
