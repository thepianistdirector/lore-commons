// SPDX-License-Identifier: AGPL-3.0-only
// The callable API uses a verified snapshot. No operation receives a path or a writer.
const Evidence = (() => {
  "use strict";
  const reader = typeof module === "undefined" ? Reader : require("./reader.js");
  // Lowercasing Greek can turn the same sigma into ς or σ depending on
  // the next character. Fold both forms for search only, never for anchors.
  const normalize = s => s.normalize("NFC").toLowerCase().replaceAll("ς", "σ");
  const bytes = s => new TextEncoder().encode(s).length;
  const string = maxLength => ({type: "string", minLength: 1, maxLength});
  const integer = (minimum, maximum) => ({type: "integer", minimum, maximum});
  function tool(name, description, properties = {}, required = Object.keys(properties)) {
    return {name, description,
      inputSchema: {type: "object", properties, required, additionalProperties: false},
      annotations: {readOnlyHint: true, openWorldHint: false}};
  }

  const tools = [
    tool("library.search", "Find a literal phrase across editions. Results carry exact locations.", {query: string(256)}),
    tool("passage.open", "Read one line with neighbors. Editions start at 1.", {
      source: integer(1, 2), edition: integer(1, 10), line: integer(1, 1000)
    }),
    tool("claim.challenge", "Inspect both cited accounts for times and wording to check. No truth verdict.", {claim: string(8000)}, []),
    tool("correction.trace", "List recorded decisions and compare each pin to the latest text."),
    tool("note.excerpt", "Return both exact cited lines as a draft for review. No model required."),
    tool("note.propose", "Return a draft for human review, bound to this snapshot. Never applies it.", {text: string(8000)})
  ];

  function validate(name, args) {
    const schema = tools.find(t => t.name === name)?.inputSchema;
    if (!schema || !args || typeof args !== "object" || Array.isArray(args) ||
        schema.required.some(k => !Object.hasOwn(args, k))) throw new Error("Invalid operation or missing argument.");
    for (const [k, value] of Object.entries(args)) {
      const field = schema.properties[k];
      if (!Object.hasOwn(schema.properties, k) || !(field.type === "integer"
        ? Number.isInteger(value) && value >= field.minimum && value <= field.maximum
        : typeof value === "string" && value.isWellFormed() && value.trim() &&
          !value.includes("\0") && value.length <= field.maxLength)) throw new Error("Invalid argument.");
    }
  }

  function rows(text) {
    const result = [];
    let offset = 0;
    for (const match of text.matchAll(/([^\r\n]*)(\r\n|\r|\n|$)/g)) {
      const quote = match[1];
      const end = offset + bytes(quote);
      result.push({quote, start: offset, end});
      offset = end + match[2].length;
      if (!match[2]) break;
    }
    return result;
  }

  function trace(s) {
    const anchor = reader.resolve(s);
    const latest = s.versions.at(-1);
    const matches = rows(latest.text).flatMap((row, i) =>
      row.quote === anchor.quote ? [{line: i + 1, start: row.start}] : []);
    const match = matches.some(x => x.line === anchor.line && x.start === anchor.start)
      ? "same location" : matches.length > 1 ? "ambiguous" : matches.length ? "moved" : "no exact match";
    return {source: s.id, status: reader.status(s), anchor, match, matches,
      latest: latest.digest, decisions: s.history};
  }

  function times(text, {strict = false} = {}) {
    const values = new Set();
    // Interpret attached and spaced AM/PM markers before checking a bare time.
    const clock = /\b(\d{1,2}):(\d{2})(?:[ \t]*([ap])\.?m\b\.?|\b)/gi;
    for (const [, hours, minutes, suffix] of text.matchAll(clock)) {
      let hour = Number(hours);
      if (Number(minutes) > 59 || (suffix ? hour < 1 || hour > 12 : hour > 23)) {
        if (strict) throw new Error("Unrecognized time");
        continue;
      }
      if (suffix) hour = hour % 12 + (suffix.toLowerCase() === "p" ? 12 : 0);
      values.add(String(hour).padStart(2, "0") + ":" + minutes);
    }
    return [...values];
  }

  function challenge(book, claim) {
    const accounts = book.sources.map(source => {
      const anchor = reader.resolve(source);
      return {anchor, times: times(anchor.quote), status: reader.status(source)};
    });
    const distinct = new Set(accounts.flatMap(a => a.times));
    const warnings = [];
    const [first, second] = accounts.map(a => a.times);
    if (first.length && second.length &&
        (first.length !== second.length || first.some(time => !second.includes(time)))) {
      warnings.push("The accounts mention different times. Check what each time describes.");
    }
    if (times(claim).some(t => !distinct.has(t))) warnings.push("A time in this draft is absent from both cited lines.");
    if (accounts.some(a => a.status !== "Current")) warnings.push("At least one citation points to an earlier edition.");
    if (!warnings.length) warnings.push("Read both accounts. Matching words alone cannot establish a conclusion.");
    return {claim, accounts, warnings};
  }

  async function open(packet) {
    const book = await reader.unpack(packet);
    const base = JSON.parse(packet).sha256;
    function call(name, args = {}) {
      validate(name, args);
      switch (name) {
        case "library.search": {
          const hits = [];
          const query = normalize(args.query);
          for (const s of book.sources) {
            for (const [i, v] of s.versions.entries()) {
              for (const [j, quote] of reader.lines(v.text).entries()) {
                if (!normalize(quote).includes(query)) continue;
                hits.push({source: s.id, name: s.name, digest: v.digest, quote,
                  location: {source: s.id, edition: i+1, line: j+1}});
                if (hits.length === 50) return hits;
              }
            }
          }
          return hits;
        }
        case "passage.open": {
          const v = book.sources[args.source-1].versions[args.edition-1];
          const all = v && rows(v.text);
          const line = all?.[args.line-1];
          if (!line) throw new Error("No such passage.");
          return {...args, ...line, digest: v.digest,
            context: all.slice(Math.max(0, args.line-3), args.line+2).map(x => x.quote)};
        }
        case "correction.trace": return structuredClone(book.sources.map(trace));
        case "claim.challenge": return structuredClone(challenge(book, args.claim ?? book.note));
        case "note.excerpt": {
          const text = book.sources.map(s => {
            const literal = reader.resolve(s).quote.replace(/\[\d+\]/g, "\\$&");
            return "“" + literal + "” [" + s.id + "]";
          }).join("\n\n");
          return call("note.propose", {text});
        }
        case "note.propose": {
          if (/(?<!\\)\[(?![12]\])\d+\]/.test(args.text)) throw new Error("Unknown citation number.");
          return {format: "pier-proposal/1", base, text: args.text};
        }
      }
    }
    function review(proposal) {
      if (proposal?.format !== "pier-proposal/1" || Object.keys(proposal).length !== 3)
        throw new Error("Invalid proposal.");
      if (proposal.base !== base) throw new Error("This proposal is stale. Export a fresh copy and request a new draft.");
      const checked = call("note.propose", {text: proposal.text});
      return {before: book.note, after: checked.text, ...call("claim.challenge", {claim: checked.text})};
    }
    return {call, review};
  }
  return {open, tools, times};
})();

if (typeof module !== "undefined") module.exports = Evidence;
