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
  async function review(book, text) {
    const packet = reader.parsePacket(text);
    const r = packet.reply;
    const validText = (s, n) => typeof s === "string" && s.trim() && s.isWellFormed() &&
      !s.includes("\0") && s.length <= n;
    if (Object.keys(packet).length !== 2 || r?.format !== "pier-reply/1" ||
        Object.keys(r).length !== 7 || !validText(r.by, 80) || !validText(r.text, 8000) ||
        !["dispute", "question", "support", "translation"].includes(r.position) ||
        typeof r.language !== "string" || !/^[a-z]{2,3}$/.test(r.language) ||
        !r.included || JSON.stringify(Object.keys(r.included)) !== '["first","second","note"]' ||
        JSON.parse(await reader.pack(r)).sha256 !== packet.sha256)
      throw new Error("Invalid response.");
    const base = JSON.parse(await select(book, r.included)).sha256;
    if (base !== r.base) throw new Error("This response is for another selection. Read it with the original copy.");
    return r;
  }
  return {select, review};
})();

if (typeof module !== "undefined") module.exports = Exchange;
