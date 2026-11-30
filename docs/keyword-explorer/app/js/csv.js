/* csv.js: read an Ahrefs Keywords Explorer export in the browser.
   The file never leaves the page; only the rows that stage 2 needs are sent to Claude. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  /** Ahrefs exports are often UTF-16 with tabs; handle the byte-order marks. */
  function decode(buffer) {
    const b = new Uint8Array(buffer);
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
    let text = new TextDecoder("utf-8").decode(b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? b.subarray(3) : b);
    if (text.indexOf("\u0000") > -1 && text.indexOf("\u0000") < 20) text = new TextDecoder("utf-16le").decode(b);
    return text;
  }

  function detectDelimiter(text) {
    const first = text.slice(0, text.search(/\r?\n/) === -1 ? text.length : text.search(/\r?\n/));
    const counts = { "\t": 0, ",": 0, ";": 0 };
    let quoted = false;
    for (const ch of first) {
      if (ch === '"') quoted = !quoted;
      else if (!quoted && ch in counts) counts[ch]++;
    }
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  }

  /** Small RFC 4180 reader: quotes, escaped quotes and newlines inside fields. */
  function parse(text) {
    const delim = detectDelimiter(text);
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else quoted = false;
        } else field += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === delim) { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.some((c) => c.trim() !== "")) rows.push(row);
        row = [];
      } else field += ch;
    }
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    return rows;
  }

  const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const SYNONYMS = {
    keyword: ["keyword", "keywords", "query", "term"],
    volume: ["volume", "searchvolume", "sv", "monthlysearches", "monthlyvolume"],
    kd: ["kd", "difficulty", "keyworddifficulty"],
    cpc: ["cpc", "costperclick"],
    globalVolume: ["globalvolume", "globalsv", "globalsearchvolume"],
    trafficPotential: ["trafficpotential", "tp"],
    intent: ["intents", "intent", "searchintent"],
    serp: ["serpfeatures", "serpfeature", "serp"],
  };
  const LABELS = {
    keyword: "Keyword", volume: "Volume", kd: "KD", cpc: "CPC", globalVolume: "Global volume",
    trafficPotential: "Traffic potential", intent: "Intent", serp: "SERP features",
  };

  function num(v) {
    const s = String(v == null ? "" : v).replace(/[,\s$]/g, "");
    if (s === "" || isNaN(Number(s))) return null;
    return Number(s);
  }
  function firstIntent(v) {
    const s = String(v || "").split(/[,;|]/)[0].trim();
    return s || "";
  }

  const MAX_ROWS = 120;

  /** Read an ArrayBuffer and return {keywords, info}. Throws an Error with a readable message. */
  function read(buffer) {
    const rows = parse(decode(buffer));
    if (rows.length < 2) throw new Error("The file has no data rows. Export from Keywords Explorer and try again.");
    const headers = rows[0].map(norm);
    const col = {};
    for (const [field, names] of Object.entries(SYNONYMS)) {
      const i = headers.findIndex((h) => names.includes(h));
      if (i > -1) col[field] = i;
    }
    if (col.keyword == null) throw new Error("No Keyword column found. The first row should hold column names such as Keyword, Volume and Difficulty.");

    const parsed = [];
    for (const r of rows.slice(1)) {
      const keyword = String(r[col.keyword] || "").trim();
      if (!keyword) continue;
      parsed.push({
        keyword,
        volume: col.volume != null ? num(r[col.volume]) : null,
        kd: col.kd != null ? num(r[col.kd]) : null,
        cpc: col.cpc != null ? num(r[col.cpc]) : null,
        globalVolume: col.globalVolume != null ? num(r[col.globalVolume]) : null,
        trafficPotential: col.trafficPotential != null ? num(r[col.trafficPotential]) : null,
        intent: col.intent != null ? firstIntent(r[col.intent]) : "",
        serp: col.serp != null ? String(r[col.serp] || "") : "",
      });
    }
    const unique = KE.dedupe(parsed);
    if (!unique.length) throw new Error("No keywords found under the Keyword column.");
    const byVolume = unique.slice().sort((a, b) => (b.volume == null ? -1 : b.volume) - (a.volume == null ? -1 : a.volume));
    const used = byVolume.slice(0, MAX_ROWS);
    const found = Object.keys(col).map((f) => LABELS[f]);
    const missing = Object.keys(SYNONYMS).filter((f) => col[f] == null).map((f) => LABELS[f]);
    return {
      keywords: used,
      info: { totalRows: unique.length, usedRows: used.length, found, missing },
    };
  }

  KE.csv = { read, parse, decode, MAX_ROWS };
})();
