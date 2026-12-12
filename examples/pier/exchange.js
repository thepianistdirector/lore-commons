// SPDX-License-Identifier: AGPL-3.0-only
"use strict";

// Build a fresh allowlisted object. A withheld account carries only the
// pinned digest, so earlier versions, filenames and event quotes stay local.
const Exchange = (() => {
  const reader = typeof module === "undefined" ? Reader : require("./reader.js");
  async function select(book, flags = {}) {
    for (const [key, value] of Object.entries(flags)) {
      if (!["first", "second", "note"].includes(key) || typeof value !== "boolean")
        throw new Error("Invalid selection.");
    }
    const allowed = [flags.first === true, flags.second === true];
    const includeNote = flags.note === true;
    const copy = await reader.unpack(await reader.pack(book));
    const sources = copy.sources.map((source, index) => allowed[index] ? source : {
      id: source.id, withheld: true, digest: reader.resolve(source).digest
    });
    return reader.pack({format:"pier-exchange/1", note:includeNote ? copy.note : null, sources});
  }
  return {select};
})();

if (typeof module !== "undefined") module.exports = Exchange;
