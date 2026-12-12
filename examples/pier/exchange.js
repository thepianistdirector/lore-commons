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
    const includes = key => Object.hasOwn(flags, key) && flags[key] === true;
    const allowed = [includes("first"), includes("second")];
    const includeNote = includes("note");
    // Check the complete history, but apply the packet limit to the selection.
    const copy = await reader.validateBook(structuredClone(book));
    const sources = copy.sources.map((source, index) => allowed[index] ? source : {
      id: source.id, withheld: true, digest: reader.resolve(source).digest
    });
    return reader.pack({format:"pier-exchange/1", note:includeNote ? copy.note : null, sources});
  }
  return {select};
})();

if (typeof module !== "undefined") module.exports = Exchange;
