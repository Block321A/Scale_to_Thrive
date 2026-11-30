/* core.js: constants and helpers shared by every other script.
   Nothing here touches the network or Claude. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  /* ---------- vocabulary ---------- */
  KE.INTENT_SHORT = { Informational: "Info", Commercial: "Comm", Transactional: "Trans", Navigational: "Nav" };
  KE.INTENTS = Object.keys(KE.INTENT_SHORT);
  KE.SERP_FEATURES = [
    "Featured snippet", "People Also Ask", "Video", "Image pack", "Sitelinks",
    "Top stories", "Knowledge panel", "Reviews", "Local pack", "Shopping",
  ];
  KE.RANK_LEVELS = ["Easy", "Medium", "Hard", "Very hard"];
  KE.PRIORITIES = [
    { id: "P1", min: 85, label: "Target first", range: "Score 85–100" },
    { id: "P2", min: 75, label: "Strong targets", range: "Score 75–84" },
    { id: "P3", min: 65, label: "Secondary targets", range: "Score 65–74" },
    { id: "P4", min: 0, label: "Longer-term targets", range: "Score below 65" },
  ];
  KE.priorityOf = (score) => (KE.PRIORITIES.find((p) => score >= p.min) || KE.PRIORITIES[3]).id;

  KE.GEOGRAPHY = {
    both: "India + Worldwide",
    india: "India only",
    world: "Worldwide only",
  };
  KE.MARKET_PRIORITY = {
    equal: "Equal priority India and worldwide",
    india: "India first, worldwide second",
    world: "Worldwide first, India second",
  };

  /* ---------- numbers ---------- */
  function tokenToNumber(tok) {
    const m = /^\$?\s*([\d,]*\.?\d+)\s*([kKmM]?)\+?$/.exec(String(tok).trim());
    if (!m) return NaN;
    let v = parseFloat(m[1].replace(/,/g, ""));
    const s = m[2].toLowerCase();
    if (s === "k") v *= 1e3;
    else if (s === "m") v *= 1e6;
    return v;
  }
  /** One sortable number for "100–1K", "$0.30–2.00", 1300 or "45". Unknown sorts last. */
  KE.sortValue = function (val) {
    if (typeof val === "number") return val;
    if (val == null || val === "") return -1;
    const nums = String(val).split(/\s*[–—-]\s*/).map(tokenToNumber).filter((n) => !isNaN(n));
    if (!nums.length) return -1;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  };
  KE.kdLevel = function (kd) {
    const v = KE.sortValue(kd);
    if (v < 0) return "none";
    if (v < 30) return "easy";
    if (v < 50) return "medium";
    if (v < 70) return "hard";
    return "vhard";
  };
  KE.volLevel = function (vol) {
    const v = KE.sortValue(vol);
    if (v < 0) return "none";
    if (v < 100) return "low";
    if (v < 1000) return "medium";
    return "high";
  };
  KE.fmtCpc = function (c) {
    if (c == null || c === "") return "–";
    if (typeof c === "number") return "$" + c.toFixed(2);
    const s = String(c).trim();
    return s.startsWith("$") ? s : "$" + s;
  };
  KE.fmtNum = function (n) {
    if (n == null || n === "") return "–";
    if (typeof n === "number") return n.toLocaleString();
    return String(n);
  };

  /* ---------- keyword records ---------- */
  function asText(v) {
    if (typeof v === "number") return v;
    // "30-45" -> "30–45" so ranges look the same however Claude wrote them
    return String(v == null ? "" : v).trim().replace(/(\d[kKmM]?)\s*-\s*(?=\d)/g, "$1–");
  }
  function canonIntent(v) {
    const s = String(v || "").toLowerCase();
    if (s.startsWith("nav")) return "Navigational";
    if (s.startsWith("trans")) return "Transactional";
    if (s.startsWith("comm")) return "Commercial";
    return "Informational";
  }
  function canonRank(v) {
    const s = String(v || "").toLowerCase();
    if (s.startsWith("very")) return "Very hard";
    if (s.startsWith("hard")) return "Hard";
    if (s.startsWith("easy")) return "Easy";
    return "Medium";
  }
  function canonSerp(v) {
    const list = Array.isArray(v) ? v : String(v || "").split(/[,;|]/);
    const out = [];
    for (const item of list) {
      const s = String(item).toLowerCase().trim();
      let f = null;
      if (s.includes("featured") || s.includes("snippet")) f = "Featured snippet";
      else if (s.includes("people also") || s === "paa") f = "People Also Ask";
      else if (s.includes("video")) f = "Video";
      else if (s.includes("image")) f = "Image pack";
      else if (s.includes("sitelink")) f = "Sitelinks";
      else if (s.includes("top stor") || s.includes("news")) f = "Top stories";
      else if (s.includes("knowledge")) f = "Knowledge panel";
      else if (s.includes("review")) f = "Reviews";
      else if (s.includes("local")) f = "Local pack";
      else if (s.includes("shopping")) f = "Shopping";
      if (f && !out.includes(f)) out.push(f);
    }
    return out.slice(0, 4);
  }
  function clampScore(v) {
    const n = Math.round(Number(v));
    if (isNaN(n)) return 0;
    return Math.max(0, Math.min(100, n));
  }
  /** Turn one record from Claude, the sample data or a CSV into the shape every table reads. */
  KE.normalizeKeyword = function (raw, src) {
    const r = raw || {};
    const pick = (...keys) => {
      for (const k of keys) if (r[k] != null && r[k] !== "") return r[k];
      return "";
    };
    const kw = {
      keyword: String(pick("keyword", "term", "query")).trim(),
      volume: asText(pick("volume", "indiaVolume", "india_volume", "searchVolume")),
      kd: asText(pick("kd", "difficulty", "keywordDifficulty")),
      cpc: asText(pick("cpc", "CPC")),
      globalVolume: asText(pick("globalVolume", "global_volume", "globalSV", "global")),
      trafficPotential: asText(pick("trafficPotential", "traffic_potential", "tp")),
      intent: canonIntent(pick("intent", "searchIntent")),
      serp: canonSerp(pick("serp", "serpOpportunities", "serpFeatures")),
      rankingDifficulty: canonRank(pick("rankingDifficulty", "ranking_difficulty")),
      rankingNote: String(pick("rankingNote", "ranking_note")).trim().slice(0, 140),
      score: clampScore(pick("score")),
      src: src || r.src || "est",
    };
    return kw.keyword ? kw : null;
  };
  KE.dedupe = function (list) {
    const seen = new Set();
    return list.filter((k) => {
      const key = k.keyword.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  /** Every keyword in a stage, in cluster order. */
  KE.allKeywords = function (clusters) {
    return (clusters || []).flatMap((c) => c.keywords.map((k) => Object.assign({ cluster: c.title, clusterId: c.id }, k)));
  };

  /* ---------- DOM ---------- */
  /** h("div", {class:"x", onclick:fn}, child, ...). Strings always become text nodes, never markup. */
  KE.h = function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k === "dataset") Object.assign(el.dataset, v);
        else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
        else if (k === "value" || k === "checked" || k === "disabled" || k === "selected") el[k] = v;
        else el.setAttribute(k, v === true ? "" : String(v));
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };

  const ICONS = {
    arrow: "M5 12h14M12 5l7 7-7 7",
    check: "M20 6L9 17l-5-5",
    download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
    upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
    search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
    layers: "M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
    link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
    calendar: "M3 4h18v18H3zM16 2v4M8 2v4M3 10h18",
    chart: "M12 20V10M18 20V4M6 20v-4",
    shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
    globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
    alert: "M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z",
    x: "M18 6L6 18M6 6l12 12",
    refresh: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
    stop: "M6 6h12v12H6z",
    file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
    chevron: "M6 9l6 6 6-6",
    play: "M5 3l14 9-14 9z",
    trend: "M23 6l-9.5 9.5-5-5L1 18M17 6h6v6",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    flag: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7",
    home: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10",
  };
  KE.icon = function (name, size) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    const s = String(size || 18);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", s);
    svg.setAttribute("height", s);
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", ICONS[name] || ICONS.arrow);
    svg.append(p);
    return svg;
  };

  KE.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /** CSV text for the keyword tables of one stage. */
  KE.keywordsToCsv = function (clusters) {
    const head = ["Cluster", "Keyword", "Volume", "KD", "CPC", "Global Volume", "Traffic Potential", "Search Intent", "SERP Opportunities", "Ranking Difficulty", "Score", "Priority", "Source"];
    const esc = (v) => {
      const s = String(v == null ? "" : v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const rows = KE.allKeywords(clusters).map((k) =>
      [k.cluster, k.keyword, k.volume, k.kd, k.cpc, k.globalVolume, k.trafficPotential, k.intent, k.serp.join("; "), k.rankingDifficulty, k.score, KE.priorityOf(k.score), k.src === "csv" ? "Ahrefs export" : "Estimated"].map(esc).join(",")
    );
    return [head.join(",")].concat(rows).join("\r\n");
  };
})();
