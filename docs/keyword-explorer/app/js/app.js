/* app.js: the interface. Intake form, step-by-step run, report, second form, saved runs.
   Nothing from Claude, a CSV or storage is ever written as markup: every value goes through
   KE.h(), which creates text nodes. */
(function () {
  "use strict";
  const KE = window.KE;
  const { h, icon } = KE;
  const $ = (s, r) => (r || document).querySelector(s);
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const DEFAULT_ABOUT =
    "Scale to Thrive runs 12-week hybrid training programs for freshers, recent graduates and training partners: a Job-Oriented IT Skills program (Linux, Shell scripting, Python, REST API, PostgreSQL, Git, AWS S3) and an Advanced Excel program. Both are hands-on, with labs, portfolio projects and career preparation. Placement is not guaranteed.";
  const cleanText = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

  /* ---------- storage (best effort; the page works without it) ---------- */
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
    },
  };

  /* ---------- state ---------- */
  const prefs = store.get("ke:prefs", {}) || {};
  const state = {
    prefs: {
      geography: prefs.geography || "both",
      websiteType: cleanText(prefs.websiteType, 60) || "Educational website",
      objective: cleanText(prefs.objective, 60) || "Brand visibility",
      about: typeof prefs.about === "string" ? prefs.about : DEFAULT_ABOUT,
    },
    report: null,
    steps: { s1: [], s2: [], s3: [] },
    running: null,
    s2Visible: false,
    s3Visible: false,
    f3: null,
    restored: false,
    csv: null,
    csvError: "",
    sort: {},
    filters: { q: "", intent: "", priority: "", kd: "all", vol: "all" },
    sample: undefined,
    downloads: undefined,
    claude: "checking", // checking | ready | unavailable
    f2: null,
  };

  /* ---------- small components ---------- */
  const pill = (text, cls, title) => h("span", { class: "pill " + (cls || ""), title }, text);
  const STATUS = {
    est: ["Estimated", "st-est", "Estimated by Claude. Not Ahrefs or Google data."],
    cls: ["Analyst classified", "st-cls", "Judged by Claude from the site and the keyword."],
    src: ["Ahrefs export", "st-src", "Taken from the Ahrefs export you uploaded."],
    kn: ["Claude's knowledge", "st-kn", "Written from Claude's own knowledge, not a live search."],
    na: ["Not available", "st-na", "This tool cannot measure it."],
  };
  const statusPill = (key) => pill(STATUS[key][0], STATUS[key][1], STATUS[key][2]);
  const dot = (key) => h("span", { class: "dot " + STATUS[key][1], title: STATUS[key][0], role: "img", "aria-label": STATUS[key][0] });
  const para = (text, cls) => (text ? h("p", { class: cls || "" }, text) : null);
  const callout = (label, text, cls) => (text ? h("p", { class: "callout " + (cls || "") }, h("strong", {}, label + " "), text) : null);
  const spinner = () => h("span", { class: "spinner", role: "img", "aria-label": "Working" });

  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("show"), 3600);
  }
  async function copyText(text, button) {
    try {
      await navigator.clipboard.writeText(text);
      if (button) {
        const old = button.textContent;
        button.textContent = "Copied";
        setTimeout(() => (button.textContent = old), 1600);
      } else toast("Copied");
    } catch (e) {
      toast("This view blocks copying. Select the text and copy it by hand.");
    }
  }
  function scrollToEl(el) {
    if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  /* ---------- tables ---------- */
  function simpleTable(cols, rows, label) {
    const head = h("tr", {}, cols.map((c) => h("th", { scope: "col", class: c.num ? "num" : "" }, c.label)));
    const body = rows.map((r, i) =>
      h("tr", {}, cols.map((c) => h("td", { class: (c.num ? "num " : "") + (c.cls || ""), "data-label": c.label }, c.render ? c.render(r, i) : r[c.key])))
    );
    return h("div", { class: "tablewrap", tabindex: "0", role: "region", "aria-label": label || "Table" }, h("table", { class: "tbl" }, h("thead", {}, head), h("tbody", {}, body)));
  }

  const KW_COLS = [
    { key: "keyword", label: "Keyword" },
    { key: "volume", label: "Volume", num: true, dot: "metric", tip: "Monthly search volume in your primary market" },
    { key: "kd", label: "KD", num: true, dot: "metric", tip: "Keyword Difficulty, 0 to 100" },
    { key: "cpc", label: "CPC", num: true, dot: "metric", tip: "Cost per click, USD" },
    { key: "globalVolume", label: "Global Volume", num: true, dot: "metric", tip: "Worldwide monthly search volume, including India" },
    { key: "trafficPotential", label: "Traffic Potential", num: true, dot: "metric", tip: "Monthly organic visits the best page on this topic could earn" },
    { key: "intent", label: "Search Intent", dot: "cls", tip: "Informational, Commercial, Transactional or Navigational" },
    { key: "serp", label: "SERP Opportunities", dot: "cls", tip: "Results-page features you could win, such as featured snippets and People Also Ask" },
    { key: "rankingDifficulty", label: "Ranking Difficulty", dot: "cls", tip: "Practical ranking assessment for a new site of this type" },
    { key: "score", label: "Score", num: true, dot: "cls", tip: "Strategic opportunity, 0 to 100" },
    { key: "priority", label: "Priority", dot: "cls", tip: "P1 target first, P2 strong, P3 secondary, P4 longer term" },
  ];
  function sortValueOf(k, key) {
    switch (key) {
      case "keyword": return k.keyword.toLowerCase();
      case "intent": return k.intent;
      case "serp": return k.serp.length;
      case "rankingDifficulty": return KE.RANK_LEVELS.indexOf(k.rankingDifficulty);
      case "score": return k.score;
      case "priority": return -k.score;
      default: return KE.sortValue(k[key]);
    }
  }
  function kwCell(col, k) {
    const td = (cls, ...kids) => h("td", { class: cls, "data-label": col.label }, kids);
    switch (col.key) {
      case "keyword": return td("kw-cell", h("span", { class: "kw-text" }, k.keyword));
      case "volume": case "globalVolume": case "trafficPotential": return td("num", KE.fmtNum(k[col.key]));
      case "kd": return td("num", h("span", { class: "kd kd-" + KE.kdLevel(k.kd) }, KE.fmtNum(k.kd)));
      case "cpc": return td("num", KE.fmtCpc(k.cpc));
      case "intent": return td("", h("span", { class: "intent intent-" + k.intent.toLowerCase() }, k.intent));
      case "serp": return td("serp-cell", k.serp.length ? k.serp.map((s) => h("span", { class: "chip" }, s)) : h("span", { class: "muted" }, "None"));
      case "rankingDifficulty": return td("", h("span", { class: "rank rank-" + k.rankingDifficulty.toLowerCase().replace(" ", "") , title: k.rankingNote || ""}, k.rankingDifficulty));
      case "score": return td("num", h("span", { class: "score" }, h("span", { class: "score-bar" }, h("span", { style: { width: k.score + "%" } })), h("span", { class: "score-num" }, k.score)));
      case "priority": { const p = KE.priorityOf(k.score); return td("", pill(p, "prio prio-" + p.toLowerCase())); }
      default: return td("", "");
    }
  }
  function keywordTable(tableId, keywords) {
    const fromFile = keywords.some((k) => k.src === "csv");
    const cur = state.sort[tableId];
    let rows = keywords.slice();
    if (cur) {
      rows.sort((a, b) => {
        const x = sortValueOf(a, cur.key), y = sortValueOf(b, cur.key);
        const c = typeof x === "string" ? x.localeCompare(y) : x - y;
        return cur.dir === "asc" ? c : -c;
      });
    }
    const wrap = h("div", { class: "tablewrap", tabindex: "0", role: "region", "aria-label": "Keyword table" });
    const head = h("tr", {}, KW_COLS.map((c) => {
      const active = cur && cur.key === c.key;
      const btn = h("button", {
        type: "button", class: "th-btn", title: c.tip || "Sort by " + c.label,
        onclick: () => {
          const prev = state.sort[tableId];
          state.sort[tableId] = { key: c.key, dir: prev && prev.key === c.key && prev.dir === "desc" ? "asc" : "desc" };
          wrap.replaceWith(keywordTable(tableId, keywords));
        },
      }, c.label, active ? h("span", { class: "sort-mark", "aria-hidden": "true" }, cur.dir === "asc" ? "▲" : "▼") : null);
      const kind = c.dot === "metric" ? (fromFile ? "src" : "est") : c.dot;
      return h("th", { scope: "col", class: c.num ? "num" : "", "aria-sort": active ? (cur.dir === "asc" ? "ascending" : "descending") : "none" }, btn, kind ? dot(kind) : null);
    }));
    const body = rows.map((k) => h("tr", {}, KW_COLS.map((c) => kwCell(c, k))));
    wrap.append(h("table", { class: "tbl kw-tbl" }, h("thead", {}, head), h("tbody", {}, body)));
    return wrap;
  }
  const legend = (fromFile) =>
    h("p", { class: "legend" },
      h("span", {}, dot(fromFile ? "src" : "est"), fromFile ? "From your Ahrefs export" : "Estimated by Claude"),
      h("span", {}, dot("cls"), "Analyst classified"),
      h("span", { class: "muted" }, "Click a column heading to sort."));

  /* ---------- filters (stage 2) ---------- */
  const KD_FILTERS = { all: "All levels", easy: "Easy (under 30)", medium: "Medium (30–49)", hard: "Hard (50–69)", vhard: "Very hard (70+)" };
  const VOL_FILTERS = { all: "All levels", low: "Low (under 100)", medium: "Medium (100–999)", high: "High (1,000+)" };
  function applyFilters(list) {
    const f = state.filters, q = f.q.trim().toLowerCase();
    return list.filter((k) =>
      (!q || k.keyword.toLowerCase().includes(q)) &&
      (!f.intent || k.intent === f.intent) &&
      (!f.priority || KE.priorityOf(k.score) === f.priority) &&
      (f.kd === "all" || KE.kdLevel(k.kd) === f.kd) &&
      (f.vol === "all" || KE.volLevel(k.volume) === f.vol)
    );
  }
  const filtersActive = () => { const f = state.filters; return !!(f.q || f.intent || f.priority || f.kd !== "all" || f.vol !== "all"); };

  function clusterBlock(prefix, c, mode) {
    const all = c.keywords;
    const shown = mode === "s2" ? applyFilters(all) : all;
    return h("div", { class: "cluster" },
      h("div", { class: "cluster-head" },
        h("h4", {}, "Cluster " + c.id + ": " + c.title),
        pill(shown.length === all.length ? all.length + " keywords" : shown.length + " of " + all.length + " keywords", "count")),
      mode === "s1" ? callout("Assessment:", c.assessment) : null,
      shown.length ? keywordTable(prefix + c.id, shown) : h("p", { class: "muted empty" }, "No keywords in this cluster match the filters."),
      mode === "s2" ? callout("SEO action:", c.seoAction, "action") : null);
  }

  /* ---------- report sections ---------- */
  const JUMP = {
    "s1-competitors": "Competitors", "s1-keywords": "Keywords", "s1-shortlist": "Shortlist", "s1-structure": "Site structure",
    "s1-content": "Content plan", "s1-geo": "India vs worldwide", "s1-priorities": "On-page priorities", "s1-status": "Metric status",
    "next-stage": "Next stage", "s2-config": "Configuration", "s2-serp": "SERP validation", "s2-db": "Keyword database",
    "s2-top": "Priority list", "s2-map": "URL map", "s2-effort": "Targeting", "s2-roadmap": "90-day roadmap", "s2-kpis": "KPIs", "s2-final": "Final assessment",
    "next-strategy": "Next stage", "s3-head": "Stage 3", "s3-method": "Methodology", "s3-top": "Top 20", "s3-topics": "Parent topics", "s3-cannibal": "Cannibalization",
    "s3-competitors": "Competitors", "s3-gaps": "Content gaps", "s3-recs": "Recommendations", "s3-final": "PDF report",
  };
  const card = (id, eyebrow, title, ...kids) =>
    h("section", { class: "card", id }, h("header", { class: "card-head" }, h("p", { class: "eyebrow" }, eyebrow), h("h3", {}, title)), kids);
  const cardIcon = (id, name) => { void id; return icon(name, 20); };

  function secCompetitors(s1) {
    return card("s1-competitors", "Stage 1 · Section 1", "Competitor landscape",
      para(s1.positioning, "lead-p"),
      simpleTable([{ label: "Competitor category", key: "category" }, { label: "What they target", key: "targets" }, { label: "SEO implication", key: "implication" }], s1.competitors, "Competitor landscape"),
      s1.examples && s1.examples.length ? h("ul", { class: "examples" }, s1.examples.map((e) => h("li", {}, h("strong", {}, e.name + ": "), e.detail))) : null,
      h("p", { class: "caveat" }, statusPill("kn"), "Claude cannot browse, so these examples come from its knowledge, not a live search."),
      callout("Observation:", s1.observation));
  }
  function secKeywords1(s1, report) {
    const fromFile = false;
    void report;
    return card("s1-keywords", "Stage 1 · Section 2", "Keyword metrics by cluster",
      para("All figures are directional estimates for keyword planning, not verified Ahrefs or Google Keyword Planner data. Volume is for your primary market; Global Volume includes India.", "note"),
      legend(fromFile),
      s1.clusters.map((c) => clusterBlock("t1-", c, "s1")));
  }
  function secShortlist(s1) {
    const oppCls = (o) => (o === "High" ? "opp-high" : "opp-medium");
    return card("s1-shortlist", "Stage 1 · Section 3", "Keyword opportunity shortlist",
      para("Recommended initial targets, best first.", "note"),
      simpleTable([
        { label: "Priority", num: true, render: (r, i) => i + 1 },
        { label: "Keyword", key: "keyword", cls: "kw-cell" },
        { label: "KD estimate", num: true, render: (r) => h("span", { class: "kd kd-" + KE.kdLevel(r.kd) }, r.kd) },
        { label: "Volume potential", key: "volumePotential" },
        { label: "Opportunity", render: (r) => pill(r.opportunity, "opp " + oppCls(r.opportunity)) },
      ], s1.shortlist, "Opportunity shortlist"),
      para("Opportunity ratings are Claude's strategic assessments, not Ahrefs scores.", "caveat"),
      callout("Recommendation:", s1.shortlistNote));
  }
  function secStructure(s1) {
    const st = s1.structure;
    return card("s1-structure", "Stage 1 · Section 4", "Keyword cluster structure",
      h("div", { class: "structure" },
        h("div", { class: "structure-top" }, pill("Primary brand page", "prio prio-p1"), h("h4", {}, st.primary.title), h("p", {}, st.primary.subtitle)),
        h("div", { class: "structure-grid" }, st.clusters.map((c) => h("div", { class: "tile" }, h("h5", {}, c.title), h("p", {}, c.scope))))),
      para(st.note, "note"));
  }
  function secContent(s1) {
    return card("s1-content", "Stage 1 · Section 5", "Recommended content",
      simpleTable([
        { label: "Content title", key: "title" },
        { label: "Target keyword", key: "keyword" },
        { label: "Search intent", render: (r) => h("span", { class: "intent intent-" + r.intent.toLowerCase() }, r.intent) },
      ], s1.contentPlan, "Content plan"),
      para(s1.contentNote, "note"));
  }
  function geoBlock(title, badge, cls, g) {
    return h("div", { class: "geo" }, h("h4", {}, title), pill(badge, "prio " + cls),
      h("ul", {}, g.keywords.map((k) => h("li", {}, k))), callout("Recommended:", g.recommended));
  }
  function secGeo(s1) {
    return card("s1-geo", "Stage 1 · Section 6", "India vs worldwide strategy",
      h("div", { class: "geo-grid" }, geoBlock("India targeting", "Primary priority", "prio-p1", s1.geo.india), geoBlock("Worldwide targeting", "Secondary priority", "prio-p2", s1.geo.worldwide)));
  }
  function copyBlock(label, text) {
    const btn = h("button", { type: "button", class: "btn btn-link", onclick: () => copyText(text, btn) }, "Copy");
    return h("div", { class: "copyblock" }, h("div", { class: "copyblock-head" }, h("strong", {}, label), h("span", { class: "muted" }, text.length + " characters"), btn), h("code", {}, text));
  }
  function secPriorities(s1) {
    const cls = { Critical: "prio-crit", High: "prio-high", Medium: "prio-med" };
    return card("s1-priorities", "Stage 1 · Section 7", "SEO implementation priorities",
      simpleTable([
        { label: "Activity", key: "activity" },
        { label: "Priority", render: (r) => pill(r.priority, "prio " + (cls[r.priority] || "")) },
        { label: "Purpose", key: "purpose" },
      ], s1.implementation, "Implementation priorities"),
      s1.seoTitle ? copyBlock("Suggested homepage SEO title", s1.seoTitle) : null,
      s1.metaDescription ? copyBlock("Suggested meta description", s1.metaDescription) : null);
  }
  function statusRows(fromFile) {
    const m = fromFile ? "src" : "est";
    return [
      ["Search volumes", m], ["Keyword Difficulty", m], ["CPC", m], ["Traffic potential", m],
      ["Keyword intent", "cls"], ["SERP opportunities", "cls"], ["Ranking difficulty", "cls"],
      ["Competitor positioning", "kn"], ["Actual ranking positions", "na"],
    ];
  }
  const statusTable = (fromFile) =>
    simpleTable([{ label: "Metric", render: (r) => r[0] }, { label: "Status", render: (r) => statusPill(r[1]) }], statusRows(fromFile), "Metric verification status");
  function secStatus(report) {
    return card("s1-status", "Stage 1 · Section 8", "Actual vs estimated metrics",
      statusTable(false),
      para("For actual Ahrefs metrics, upload an Ahrefs CSV export in the next step. It should contain Search Volume, KD, CPC, Global Volume and SERP information.", "note"),
      callout("One strategic point:", report.s1.strategicPoint));
  }

  /* stage 2 */
  function secConfig(report) {
    const c = report.ctx;
    const rows = [
      ["Seed keyword", c.seed], ["Website URL", c.url || "Not provided"], ["Website category", c.websiteType],
      ["Market", KE.GEOGRAPHY[c.geography]], ["Market priority", c.geography === "both" ? { equal: "Equal", india: "India first", world: "Worldwide first" }[c.marketPriority || "equal"] : "Not applicable"],
      ["Primary objective", c.objective],
      ["Keyword difficulty", h("span", { id: "cfg-kd" }, KD_FILTERS[state.filters.kd])],
      ["Search volume", h("span", { id: "cfg-vol" }, VOL_FILTERS[state.filters.vol])],
      ["Data source", report.csvInfo ? "Ahrefs export (" + report.csvInfo.fileName + ")" : "Research-based estimates"],
    ];
    return card("s2-config", "Stage 2 · Configuration", "Research configuration",
      h("div", { class: "badges" }, pill((report.s2.clusters ? KE.allKeywords(report.s2.clusters).length : 0) + " target keywords", "count good"), pill(KE.GEOGRAPHY[c.geography], "count info"), pill(report.csvInfo ? "Ahrefs export metrics" : "Estimated metrics", "count")),
      simpleTable([{ label: "Setting", render: (r) => r[0] }, { label: "Selection", render: (r) => r[1] }], rows, "Research configuration"));
  }
  function secSerp(report) {
    const s = report.s2.serp;
    return card("s2-serp", "Stage 2 · Section 1", "Market and SERP validation",
      simpleTable([{ label: "Organization", key: "organization" }, { label: "Observed positioning", key: "positioning" }, { label: "Opportunity for you", key: "opportunity" }], s.rows, "Market and SERP validation"),
      h("p", { class: "caveat" }, statusPill("kn"), "Written from Claude's knowledge. These are examples of competing positioning, not proof of anyone's rankings."),
      callout("Market insight:", s.insight));
  }
  function filterBar() {
    const f = state.filters;
    const sel = (id, label, options, value, key) =>
      h("label", { class: "fld", for: id }, h("span", {}, label),
        h("select", { id, onchange: (e) => { state.filters[key] = e.target.value; refreshDb(); } },
          Object.entries(options).map(([v, t]) => h("option", { value: v, selected: v === value }, t))));
    return h("div", { class: "filters" },
      h("label", { class: "fld fld-search", for: "f-q" }, h("span", {}, "Search keywords"),
        h("input", { id: "f-q", type: "search", value: f.q, placeholder: "Filter by word", oninput: (e) => { state.filters.q = e.target.value; refreshDb(); } })),
      sel("f-intent", "Search intent", Object.assign({ "": "All intents" }, Object.fromEntries(KE.INTENTS.map((i) => [i, i]))), f.intent, "intent"),
      sel("f-prio", "Priority", { "": "All priorities", P1: "P1 Target first", P2: "P2 Strong", P3: "P3 Secondary", P4: "P4 Longer term" }, f.priority, "priority"),
      sel("f-kd", "Keyword difficulty", KD_FILTERS, f.kd, "kd"),
      sel("f-vol", "Search volume", VOL_FILTERS, f.vol, "vol"),
      h("button", { type: "button", class: "btn btn-link", onclick: () => { state.filters = { q: "", intent: "", priority: "", kd: "all", vol: "all" }; renderReport(); } }, "Clear filters"));
  }
  function dbTables(report) {
    const clusters = report.s2.clusters;
    const total = KE.allKeywords(clusters).length;
    const shown = KE.allKeywords(clusters).filter((k) => applyFilters([k]).length).length;
    return [
      h("p", { class: "result-count", id: "db-count", "aria-live": "polite" }, filtersActive() ? "Showing " + shown + " of " + total + " keywords" : total + " keywords in " + clusters.length + " clusters"),
      ...clusters.map((c) => clusterBlock("t2-", c, "s2")),
    ];
  }
  function secDb(report) {
    const fromFile = !!report.csvInfo;
    const legendRows = [
      ["India SV / Volume", "Monthly searches in your primary market"], ["Global SV", "Worldwide monthly searches, including India"],
      ["KD", "Keyword difficulty, 0–100"], ["CPC", "Advertising cost, USD"], ["Score", "Strategic opportunity, 0–100"],
    ];
    return card("s2-db", "Stage 2 · Section 2", "Filtered keyword database",
      report.csvInfo && report.s2.csvTotal ? para("Built from " + report.s2.csvTotal + " exported keywords. The 60 with the highest score are shown.", "note") : null,
      h("div", { class: "split" },
        h("div", {}, h("h4", {}, "Metric legend"), simpleTable([{ label: "Metric", key: 0 }, { label: "Interpretation", key: 1 }].map((c) => Object.assign(c, { render: (r) => r[c.key] })), legendRows, "Metric legend")),
        h("div", {}, h("h4", {}, "Priority classification"),
          h("ul", { class: "prio-list" }, KE.PRIORITIES.map((p) => h("li", {}, pill(p.id, "prio prio-" + p.id.toLowerCase()), h("span", {}, p.range + ": " + p.label)))))),
      legend(fromFile),
      filterBar(),
      h("div", { id: "db-tables" }, dbTables(report)));
  }
  function refreshDb() {
    const box = $("#db-tables");
    if (!box || !state.report || !state.report.s2.clusters) return;
    box.replaceChildren(...dbTables(state.report));
    const kd = $("#cfg-kd"), vol = $("#cfg-vol");
    if (kd) kd.textContent = KD_FILTERS[state.filters.kd];
    if (vol) vol.textContent = VOL_FILTERS[state.filters.vol];
  }
  function topTargets(report) {
    const urls = report.s2.urlMap || [];
    return KE.allKeywords(report.s2.clusters).sort((a, b) => b.score - a.score).slice(0, 15).map((k) => {
      const hit = urls.find((u) => u.primary.toLowerCase() === k.keyword.toLowerCase() || u.supporting.toLowerCase() === k.keyword.toLowerCase());
      return Object.assign({}, k, { page: hit ? hit.url : "" });
    });
  }
  function secTop(report) {
    return card("s2-top", "Stage 2 · Section 3", "Final priority list",
      para("The 15 highest-scoring keywords across all clusters. This list is calculated in the page from the table above.", "note"),
      simpleTable([
        { label: "Rank", num: true, render: (r, i) => i + 1 },
        { label: "Keyword", key: "keyword", cls: "kw-cell" },
        { label: "Cluster", render: (r) => r.clusterId + " · " + r.cluster },
        { label: "Search Intent", render: (r) => h("span", { class: "intent intent-" + r.intent.toLowerCase() }, r.intent) },
        { label: "KD", num: true, render: (r) => h("span", { class: "kd kd-" + KE.kdLevel(r.kd) }, KE.fmtNum(r.kd)) },
        { label: "Score", num: true, key: "score" },
        { label: "Priority", render: (r) => pill(KE.priorityOf(r.score), "prio prio-" + KE.priorityOf(r.score).toLowerCase()) },
        { label: "Target page", render: (r) => (r.page ? h("code", {}, r.page) : h("span", { class: "muted" }, "Not mapped")) },
      ], topTargets(report), "Final priority list"));
  }
  function secMap(report) {
    return card("s2-map", "Stage 2 · Section 4", "Recommended website keyword mapping",
      para("One primary page per search intent. Avoid publishing several pages for the same keyword.", "note"),
      simpleTable([{ label: "Proposed URL", render: (r) => h("code", {}, r.url) }, { label: "Primary keyword", key: "primary" }, { label: "Supporting keywords", key: "supporting" }], report.s2.urlMap, "Keyword mapping"),
      para("These are proposed URL structures, not existing website pages.", "caveat"));
  }
  function secEffort(report) {
    const e = report.s2.effort;
    const side = (title, pct, cls, items) =>
      h("div", { class: "effort " + cls }, h("h4", {}, title), h("p", { class: "effort-pct" }, pct + "%"), h("p", { class: "muted" }, "Strategic effort allocation"), h("ul", {}, items.map((i) => h("li", {}, i))));
    const single = report.ctx.geography !== "both";
    return card("s2-effort", "Stage 2 · Section 5", "India and worldwide targeting strategy",
      para(single ? "You chose " + KE.GEOGRAPHY[report.ctx.geography] + ", so all the effort goes to one market." : "Based on your market priority (" + KE.MARKET_PRIORITY[report.ctx.marketPriority || "equal"].toLowerCase() + "), the proposed content effort is split as follows.", "note"),
      h("div", { class: "effort-grid" }, e.india ? side("India SEO", e.india, "effort-in", e.indiaFocus) : null, e.worldwide ? side("Worldwide SEO", e.worldwide, "effort-ww", e.worldwideFocus) : null),
      para("These percentages represent the proposed content effort, not expected traffic distribution.", "caveat"),
      para(e.note, "note"));
  }
  function secRoadmap(report) {
    return card("s2-roadmap", "Stage 2 · Section 6", "Suggested 90-day content roadmap",
      simpleTable([{ label: "Period", key: "period" }, { label: "Work", key: "work" }, { label: "Target", key: "target" }], report.s2.roadmap, "90-day roadmap"),
      para("This is a production plan, not a promise of rankings within 90 days.", "caveat"));
  }
  function secKpis(report) {
    return card("s2-kpis", "Stage 2 · Section 7", "What should be measured",
      para("Once the website is live, track these indicators in Google Search Console and GA4.", "note"),
      simpleTable([{ label: "KPI", key: "kpi" }, { label: "What it tells you", key: "tells" }], report.s2.kpis, "KPIs"));
  }
  function roadmapDays(report) {
    let max = 0;
    for (const r of report.s2.roadmap || []) { const m = String(r.period).match(/(\d+)\D*$/); if (m) max = Math.max(max, Number(m[1])); }
    return max || 90;
  }
  function secFinal(report) {
    const all = KE.allKeywords(report.s2.clusters);
    const tile = (n, label, cls) => h("div", { class: "stat " + (cls || "") }, h("p", { class: "stat-n" }, String(n)), h("p", { class: "stat-l" }, label));
    return card("s2-final", "Stage 2 · Section 8", "Final research assessment",
      h("div", { class: "stats" },
        tile(all.length, "Keywords researched", "good"), tile(report.s2.clusters.length, "Keyword clusters", "good"),
        tile(Math.min(15, all.length), "Initial priority targets"), tile(roadmapDays(report), "Days in initial plan")),
      h("h4", {}, "Metric verification status"),
      statusTable(!!report.csvInfo),
      callout("My recommendation:", report.s2.recommendation, "action"));
  }

  /* ---------- stage 3 ---------- */
  const RISK_CLS = { High: "prio-crit", Medium: "prio-high", "Low–Medium": "prio-med", Low: "prio-p4" };
  const FOCUS_SUB = { lowkd: "Low-KD keyword targeting and content-gap analysis", volume: "Volume-led keyword targeting and content-gap analysis", balanced: "Balanced keyword targeting and content-gap analysis" };
  function stage3Banner(r) {
    const s3 = r.s3;
    return h("section", { class: "card s3-banner", id: "s3-head" },
      h("p", { class: "eyebrow" }, "Stage 3"),
      h("h2", {}, "SEO strategy"),
      h("p", { class: "lead-p" }, FOCUS_SUB[s3.focus] || FOCUS_SUB.lowkd),
      h("div", { class: "badges" }, pill(KE.FOCUS[s3.focus].label, "count good"), pill(KE.GEOGRAPHY[r.ctx.geography], "count info"), pill(KE.allKeywords(r.s2.clusters).length + " existing keywords", "count")),
      callout("Primary objective:", r.ctx.objective + " for “" + r.ctx.seed + "”, as chosen in the first form."),
      para("This stage turns the keyword database into an actionable SEO targeting strategy.", "note"));
  }
  function secS3Method(r) {
    return card("s3-method", "Stage 3 · Section 1", "Filtering methodology",
      para("Keywords are prioritised using these criteria:", "note"),
      simpleTable([{ label: "Parameter", render: (x) => x[0] }, { label: "Target", render: (x) => x[1] }], r.s3.method, "Filtering methodology"),
      para("A low KD estimate does not guarantee an easy ranking. Google competition depends on the actual results page, domain authority, content quality, topical authority and search intent.", "caveat"));
  }
  function secS3Top(r) {
    const fromFile = !!r.csvInfo;
    return card("s3-top", "Stage 3 · Section 2", "Top 20 keyword targets",
      para("Volumes, KD and CPC are carried forward from stage 2" + (fromFile ? " (from your Ahrefs export where the file gave them)" : " and are estimates") + ". Global volume includes India. Scores are Claude's assessment. This list is calculated in the page from the stage 2 database.", "note"),
      legend(fromFile),
      keywordTable("t3-top", r.s3.top));
  }
  function secS3Topics(r) {
    const t = r.s3.topics;
    return card("s3-topics", "Stage 3 · Section 3", "Parent topics and keyword clustering",
      para("The " + r.s3.top.length + " priority keywords are organised into " + t.length + " parent topics.", "note"),
      simpleTable([
        { label: "Parent topic", key: "topic" }, { label: "Primary keyword", key: "primary" },
        { label: "Secondary keywords", render: (x) => x.secondary.join(", ") }, { label: "Recommended content", key: "content" },
      ], t, "Parent topics"),
      h("h4", {}, "Detailed primary and secondary keyword mapping"),
      para("This is the proposed hierarchy. A secondary keyword should support the primary topic rather than automatically receive a separate page.", "note"),
      h("div", { class: "topic-grid" }, t.map((x, i) =>
        h("div", { class: "topic" }, h("h5", {}, "Cluster " + (i + 1) + ": " + x.topic), pill(x.pages, "prio prio-p1"),
          h("p", {}, "Primary: ", h("code", {}, x.primary)), h("p", { class: "muted small" }, "Secondary:"),
          h("ul", {}, x.secondary.map((s) => h("li", {}, s)))))));
  }
  function secS3Cannibal(r) {
    const c = r.s3.cannibal;
    const btn = h("button", { type: "button", class: "btn btn-link", onclick: () => copyText(c.control, btn) }, "Copy");
    return card("s3-cannibal", "Stage 3 · Section 4", "Keyword cannibalization analysis",
      para("Keyword cannibalization happens when several pages on the same website compete for essentially the same search intent.", "note"),
      h("h4", {}, "Potential cannibalization risks"),
      simpleTable([
        { label: "Page A", key: "a" }, { label: "Page B", key: "b" },
        { label: "Risk", render: (x) => pill(x.risk, "prio " + (RISK_CLS[x.risk] || "")) }, { label: "Recommended action", key: "action" },
      ], c.risks, "Cannibalization risks"),
      h("div", { class: "copyblock" }, h("div", { class: "copyblock-head" }, h("strong", {}, "Proposed cannibalization control"), btn), h("pre", { class: "control" }, c.control)),
      para(c.note, "caveat"));
  }
  const logoImg = (c, size) => h("img", { class: "logo", src: KE.logoSrc(c), alt: c.name + " logo", width: size, height: size });
  function competitorCard(c, i) {
    const link = c.website && /^https:\/\//.test(c.website) ? c.website : "";
    let swapped = false; // removing a focused input fires blur and change again; swap once
    const redo = () => { if (swapped || !art.isConnected) return; swapped = true; art.replaceWith(competitorCard(c, i)); };
    const web = h("input", {
      type: "url", class: "input", id: "web-" + c.id, value: c.website || "", placeholder: "https://example.com", "aria-label": "Website for " + c.name,
      onchange: (e) => { const v = KE.safeUrl(e.target.value.trim()); if (e.target.value.trim() && !v) toast("Enter a full https:// address."); c.website = v; persist(); redo(); },
    });
    const file = h("input", {
      type: "file", accept: "image/*", class: "file-input", id: "logo-" + c.id,
      onchange: async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try { c.logo = await KE.logo.fromFile(f); persist(); redo(); } catch (err) { toast((err && err.message) || "That image could not be read."); }
      },
    });
    const art = h("article", { class: "competitor" },
      logoImg(c, 72),
      h("div", { class: "competitor-body" },
        h("h4", {}, (i + 1) + ". ", link ? h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, c.name) : c.name),
        h("p", {}, c.summary),
        callout("Opportunity:", c.opportunity),
        link
          ? h("p", { class: "competitor-link" }, h("a", { href: link, target: "_blank", rel: "noopener noreferrer" }, "View " + c.name + " site ↗"), h("span", { class: "muted small" }, link))
          : h("p", { class: "muted small" }, "No link yet. Add the site address under Edit link and logo."),
        h("details", { class: "editlink" }, h("summary", {}, "Edit link and logo"),
          h("div", { class: "editrow" }, h("label", { for: "web-" + c.id }, "Website"), web),
          h("div", { class: "editrow" },
            h("label", { class: "btn btn-secondary btn-sm", for: "logo-" + c.id }, "Upload logo"), file,
            c.logo ? h("button", { type: "button", class: "btn btn-link", onclick: () => { c.logo = ""; persist(); redo(); } }, "Remove logo") : null,
            h("span", { class: "muted small" }, "PNG, JPG, SVG or WebP. Kept in this browser and placed in the PDF.")))));
    return art;
  }
  function secS3Competitors(r) {
    return card("s3-competitors", "Stage 3 · Section 5", "Competitor content-gap analysis",
      h("p", { class: "caveat" }, statusPill("kn"), "Claude cannot browse the web, so no pages were reviewed. This is a qualitative analysis from its knowledge, not an Ahrefs Content Gap report or a top-10 results comparison. Check each link before relying on it. Logos start as initials; upload the real logo under Edit link and logo."),
      h("h4", {}, "Competitor observations"),
      h("div", { class: "competitors" }, r.s3.competitors.map((c, i) => competitorCard(c, i))));
  }
  function secS3Gaps(r) {
    return card("s3-gaps", "Stage 3 · Section 6", "Content gaps to fill",
      simpleTable([{ label: "Topic", key: "topic" }, { label: "Gap in competitor content", key: "gap" }, { label: "What to publish", key: "action" }], r.s3.gaps, "Content gaps"));
  }
  function secS3Recs(r) {
    return card("s3-recs", "Stage 3 · Section 7", "Final recommendations",
      simpleTable([
        { label: "#", num: true, render: (x, i) => i + 1 }, { label: "Recommendation", key: "title", cls: "kw-cell" },
        { label: "Why and how", key: "detail" }, { label: "When", key: "when" },
      ], r.s3.recommendations, "Final recommendations"));
  }
  function pdfButton(cls) {
    const btn = h("button", { type: "button", class: "btn " + (cls || "btn-primary"), onclick: () => downloadPdf(btn) }, icon("file", 16), "Download PDF report");
    return btn;
  }
  function secS3Final(r) {
    const ok = !!(KE.pdf && KE.pdf.available());
    return card("s3-final", "Final report", "Download the detailed PDF report",
      para("One document with every table and recommendation from the three stages, including each competitor's name, link and logo.", "note"),
      h("ul", { class: "pdf-list" }, [
        "Summary, configuration and metric status",
        "Competitor landscape and competitor profiles with logo and link",
        "Keyword database by cluster, shortlist, final priority list and top 20",
        "Site structure, URL map, parent topics, cannibalization risks and control checklist",
        "Content plan, content gaps, 90-day roadmap, KPIs and final recommendations",
      ].map((t) => h("li", {}, t))),
      h("div", { class: "report-actions" }, pdfButton("btn-primary btn-lg"),
        state.downloads ? h("button", { type: "button", class: "btn btn-secondary", onclick: downloadCsv }, icon("download", 16), "Download CSV") : null,
        h("button", { type: "button", class: "btn btn-secondary", onclick: copyCsv }, icon("file", 16), "Copy CSV")),
      !ok ? para("The PDF library did not load in this view, so the PDF button is unavailable.", "caveat") : null,
      state.downloads === null ? para("This view cannot save files, so the PDF cannot be downloaded here. Open the artifact in a browser or the Claude app.", "caveat") : null);
  }
  function buildForm3() {
    const demo = state.report.demo;
    const rec = demo ? "lowkd" : KE.objectiveProfile(state.report.ctx.objective).focus;
    const options = [
      ["lowkd", "Low-KD first", "Keywords with an estimated KD up to about 35. Best for a newer site."],
      ["volume", "Volume first", "Highest-volume keywords within an estimated KD of 55."],
      ["balanced", "Balanced", "Specific queries plus a few head terms, KD up to about 45."],
    ];
    const el = h("section", { class: "card form2", id: "next-strategy" },
      h("header", { class: "card-head" }, h("p", { class: "eyebrow" }, "Next stage"), h("h3", {}, "SEO strategy")),
      h("p", { class: "note" }, "Stage 3 turns the keyword database into a targeting strategy: the top 20 targets, parent topics, a cannibalization check, competitor content gaps and final recommendations. Choose how to prioritise."),
      h("div", { class: "form2-body" },
        h("fieldset", { class: "group" }, h("legend", {}, "Strategy focus"),
          options.map(([v, label, sub]) => h("label", { class: "radio" }, h("input", { type: "radio", name: "f3-focus", value: v, checked: v === rec, disabled: demo && v !== "lowkd" }), h("span", { class: "radio-dot" }), h("span", { class: "radio-label" }, label, v === rec && !demo ? pill("Recommended for your objective", "count good") : null, h("small", {}, sub))))),
        demo ? h("p", { class: "muted small" }, "The sample report uses Low-KD first.") : null,
        h("button", { type: "button", class: "btn btn-primary btn-lg", id: "f3-go", onclick: startStage3 }, "Continue to SEO Strategy", icon("arrow", 18)),
        h("p", { class: "muted small" }, demo ? "Sample data. No Claude calls." : "Stage 3 makes 2 calls to Claude on your account. The top 20 is calculated in the page. Nothing runs until you press the button.")));
    state.f3 = { el };
    return el;
  }
  async function startStage3() {
    const r = state.report;
    if (!r) return;
    await capsReady;
    if (!r.demo && !state.sample) { toast("Claude is not available in this view."); return; }
    const picked = $("input[name='f3-focus']:checked");
    const focus = picked ? picked.value : "lowkd";
    state.s3Visible = true;
    if (r.demo) { renderReport(); scrollToEl($("#s3-head")); return; }
    KE.stage3.start(r, focus);
    state.steps.s3 = KE.pipeline.stage3Steps(r.ctx).map((s) => Object.assign(s, { status: "pending" }));
    renderReport();
    scrollToEl($("#s3-progress"));
    const ok = await runSteps("s3", 0);
    if (ok) { renderReport(); scrollToEl($("#s3-final")); }
  }
  async function downloadPdf(btn) {
    if (!(KE.pdf && KE.pdf.available())) { toast("The PDF library did not load in this view."); return; }
    if (!state.downloads) { toast("This view cannot save files. Open the artifact in a browser or the Claude app."); return; }
    const label = btn.textContent;
    btn.disabled = true; btn.replaceChildren(spinner(), "Building PDF…");
    try {
      const blob = await KE.pdf.build(state.report);
      const slug = (state.report.ctx.seed || "keywords").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "keywords";
      await state.downloads.save({ filename: slug + "-keyword-research-report.pdf", data: blob });
      toast("PDF saved");
    } catch (e) {
      if (!e || e.code !== "declined") toast("The PDF could not be saved here" + (e && e.message ? ": " + e.message : "."));
    } finally {
      btn.disabled = false; btn.replaceChildren(icon("file", 16), label);
    }
  }

  /* ---------- steps card ---------- */
  function fmtSecs(s) { return s >= 60 ? Math.floor(s / 60) + " min " + (s % 60) + " s" : s + " s"; }
  function liveText(step) {
    const secs = Math.round((Date.now() - step.startedAt) / 1000);
    return (step.chars ? "Writing… " + step.chars.toLocaleString() + " characters" : "Thinking…") + " · " + fmtSecs(secs);
  }
  function stepItem(s) {
    const mark = s.status === "running" ? spinner() : s.status === "done" ? icon("check", 16) : s.status === "error" ? icon("alert", 16) : s.status === "stopped" ? icon("stop", 14) : h("span", { class: "step-dot" });
    let side;
    if (s.status === "running") side = h("span", { class: "step-live", "data-step": s.id }, liveText(s));
    else if (s.status === "done") side = h("span", { class: "step-done" }, s.local ? "Done" : "Done · " + fmtSecs(s.seconds || 0));
    else if (s.status === "error") side = h("span", { class: "step-fail" }, "Failed");
    else if (s.status === "stopped") side = h("span", { class: "step-fail" }, "Stopped");
    else side = h("span", { class: "muted" }, "Waiting");
    return h("li", { class: "step step-" + s.status },
      h("span", { class: "step-mark" }, mark),
      h("div", { class: "step-body" }, h("p", { class: "step-title" }, s.title), h("p", { class: "step-detail" }, s.detail), s.error ? h("p", { class: "step-msg", role: "alert" }, s.error) : null),
      h("div", { class: "step-side" }, side));
  }
  function stepsCard(stage) {
    const steps = state.steps[stage];
    if (!steps.length) return null;
    const done = steps.filter((s) => s.status === "done").length;
    const allDone = done === steps.length;
    const running = state.running && state.running.stage === stage;
    const calls = steps.filter((s) => !s.local).length;
    const title = stage === "s1" ? "Stage 1 · Overview" : stage === "s2" ? "Stage 2 · Filtered keyword exploration" : "Stage 3 · SEO strategy";
    const failed = steps.find((s) => s.status === "error" || s.status === "stopped");
    const total = steps.reduce((n, s) => n + (s.seconds || 0), 0);
    const list = h("ol", { class: "steps" }, steps.map(stepItem));
    const head = h("div", { class: "steps-head" },
      h("div", {}, h("p", { class: "eyebrow" }, title),
        h("h3", {}, allDone ? "Complete" : running ? "Step " + (state.running.index + 1) + " of " + steps.length : failed ? "Paused at step " + (steps.indexOf(failed) + 1) + " of " + steps.length : "Ready"),
        h("p", { class: "muted" }, calls + (calls === 1 ? " call" : " calls") + " to Claude on your account")),
      h("div", { class: "steps-actions" },
        running ? h("button", { type: "button", class: "btn btn-secondary", onclick: stopRun }, icon("stop", 14), "Stop") : null,
        !running && failed ? h("button", { type: "button", class: "btn btn-primary", onclick: () => resume(stage) }, icon("refresh", 16), failed.status === "stopped" ? "Resume" : "Try this step again") : null));
    if (allDone) {
      return h("section", { class: "card steps-card done", id: stage + "-progress" }, head,
        h("details", {}, h("summary", {}, "Show the " + steps.length + " steps · " + fmtSecs(total)), list));
    }
    return h("section", { class: "card steps-card", id: stage + "-progress", "aria-live": "polite" }, head, list);
  }

  /* ---------- second form ---------- */
  function buildForm2() {
    const ctx = state.report.ctx;
    const both = ctx.geography === "both";
    const radio = (name, value, label, checked, extra) =>
      h("label", { class: "radio" }, h("input", { type: "radio", name, value, checked, onchange: syncForm2 }), h("span", { class: "radio-dot" }), h("span", { class: "radio-label" }, label, extra || null));
    const dropText = h("span", { class: "drop-text" }, "Choose the Ahrefs export (.csv or .tsv) or drop it here");
    const fileInput = h("input", { type: "file", id: "f2-file", accept: ".csv,.tsv,.txt,text/csv", class: "file-input", onchange: (e) => handleFile(e.target.files && e.target.files[0]) });
    const drop = h("label", { class: "drop", for: "f2-file",
      ondragover: (e) => { e.preventDefault(); drop.classList.add("over"); },
      ondragleave: () => drop.classList.remove("over"),
      ondrop: (e) => { e.preventDefault(); drop.classList.remove("over"); handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); } },
      icon("upload", 22), dropText);
    const csvInfo = h("div", { class: "csv-info", "aria-live": "polite" });
    const csvBox = h("div", { class: "csv-box", hidden: true }, drop, fileInput, csvInfo,
      h("p", { class: "muted small" }, "The file is read in this page. Only the keywords and their metrics (up to 120 rows) are sent to Claude, to group and score them. Volume, KD, CPC, global volume and traffic potential stay exactly as exported."));
    const url = h("input", { id: "f2-url", type: "text", inputmode: "url", autocomplete: "off", placeholder: "Enter your website URL (if available)", class: "input", value: ctx.url || "" });
    const go = h("button", { type: "button", class: "btn btn-primary btn-lg", id: "f2-go", onclick: startStage2 }, "Continue to Keyword Filtering", icon("arrow", 18));
    const hint = h("p", { class: "muted small", id: "f2-hint" });
    const priorityGroup = both
      ? h("fieldset", { class: "group" }, h("legend", {}, "Target market priority"),
          radio("f2-priority", "india", "India first, worldwide second", false),
          radio("f2-priority", "equal", "Equal priority India and worldwide", true),
          radio("f2-priority", "world", "Worldwide first, India second", false))
      : null;
    const el = h("section", { class: "card form2", id: "next-stage" },
      h("header", { class: "card-head" }, h("p", { class: "eyebrow" }, "Next stage"), h("h3", {}, "Filtered keyword exploration")),
      h("p", { class: "note" }, "The next stage builds a database of 60 keywords with grouping, opportunity scoring, a URL map, a 90-day roadmap and a final priority list. Before that, one more detail:"),
      h("div", { class: "form2-body" },
        h("label", { class: "group", for: "f2-url" }, h("span", { class: "legend-like" }, "Website URL"), url),
        priorityGroup,
        h("fieldset", { class: "group" }, h("legend", {}, "Keyword data source"),
          radio("f2-source", "csv", "I will upload Ahrefs CSV", false, h("small", {}, "Real metrics from your export")),
          radio("f2-source", "estimated", "Continue with estimated metrics", true, h("small", {}, "Claude estimates, labelled as estimates")),
          csvBox),
        go, hint));
    state.f2 = { el, csvBox, csvInfo, go, hint, dropText };
    syncForm2();
    return el;
  }
  const f2val = (name) => { const r = $("input[name='" + name + "']:checked"); return r ? r.value : ""; };
  function syncForm2() {
    const f = state.f2;
    if (!f) return;
    const useCsv = f2val("f2-source") === "csv";
    f.csvBox.hidden = !useCsv;
    f.csvInfo.replaceChildren();
    if (useCsv) {
      if (state.csvError) f.csvInfo.append(h("p", { class: "notice notice-error", role: "alert" }, icon("alert", 16), state.csvError));
      else if (state.csv) {
        const i = state.csv.info;
        f.csvInfo.append(
          h("p", { class: "notice notice-ok" }, icon("check", 16), h("span", {}, h("strong", {}, state.csv.fileName), " · read " + i.totalRows.toLocaleString() + " keywords" + (i.totalRows > i.usedRows ? ", using the " + i.usedRows + " with the highest volume" : ""))),
          h("p", { class: "muted small" }, "Columns found: " + i.found.join(", ") + (i.missing.length ? ". Not in the file: " + i.missing.join(", ") + "." : ".")));
      }
    }
    const ready = !useCsv || !!state.csv;
    f.go.disabled = !ready;
    const calls = useCsv && state.csv ? 1 + Math.ceil(state.csv.keywords.length / 60) + 1 : useCsv ? 0 : 4;
    f.hint.textContent = useCsv && !state.csv ? "Upload the export to continue." : "Stage 2 makes " + calls + " calls to Claude on your account. Nothing runs until you press the button.";
  }
  async function handleFile(file) {
    if (!file) return;
    state.csv = null; state.csvError = "";
    try {
      if (file.size > 25 * 1024 * 1024) throw new Error("That file is over 25 MB. Export fewer rows from Keywords Explorer.");
      const buf = await file.arrayBuffer();
      const parsed = KE.csv.read(buf);
      state.csv = { fileName: file.name, keywords: parsed.keywords, info: parsed.info };
    } catch (e) {
      state.csvError = (e && e.message) || "That file could not be read.";
    }
    syncForm2();
  }

  /* ---------- report ---------- */
  function reportHead(report) {
    const c = report.ctx;
    const csvNote = report.csvInfo ? "Ahrefs export" : "Estimated metrics";
    return h("div", { class: "report-head" },
      h("div", {},
        h("p", { class: "eyebrow" }, report.demo ? "Sample report" : "Keyword research report"),
        h("h2", {}, "“" + c.seed + "”"),
        h("div", { class: "badges" }, pill(KE.GEOGRAPHY[c.geography], "count info"), pill(c.websiteType, "count"), pill(c.objective, "count"), pill(csvNote, "count"))),
      h("div", { class: "report-actions" },
        pdfButton("btn-primary"),
        state.downloads ? h("button", { type: "button", class: "btn btn-secondary", onclick: downloadCsv }, icon("download", 16), "Download CSV") : null,
        h("button", { type: "button", class: "btn btn-secondary", onclick: copyCsv }, icon("file", 16), "Copy CSV"),
        h("button", { type: "button", class: "btn btn-link", onclick: newExploration }, "New exploration")));
  }
  function jumpBar() {
    const ids = Object.keys(JUMP).filter((id) => $("#" + id, $("#report-slot")));
    if (!ids.length) return null;
    return h("nav", { class: "jumpbar", "aria-label": "Report sections" }, h("div", { class: "jump-inner" }, ids.map((id) => h("a", { href: "#" + id, onclick: (e) => { e.preventDefault(); scrollToEl($("#" + id)); } }, JUMP[id]))));
  }
  function renderReport() {
    const slot = $("#report-slot");
    const r = state.report;
    if (!r) { slot.replaceChildren(); slot.hidden = true; return; }
    slot.hidden = false;
    const s1 = r.s1 || {};
    const kids = [reportHead(r)];
    if (r.demo) kids.push(h("p", { class: "notice notice-info" }, icon("alert", 16), h("span", {}, h("strong", {}, "Sample data. "), "These are illustrative estimates for “scale to thrive”, written by hand. Nothing here came from Claude, Ahrefs or Google, and viewing it uses none of your Claude usage.")));
    kids.push(stepsCard("s1"));
    if (s1.competitors) kids.push(secCompetitors(s1));
    if (s1.clusters) kids.push(secKeywords1(s1, r));
    if (s1.shortlist) kids.push(secShortlist(s1), secStructure(s1), secContent(s1), secGeo(s1), secPriorities(s1), secStatus(r));
    const s1Done = r.demo || (state.steps.s1.length && state.steps.s1.every((s) => s.status === "done")) || (!state.steps.s1.length && s1.shortlist);
    if (s1Done && !state.s2Visible && s1.shortlist) {
      if (!state.f2) buildForm2();
      kids.push(state.f2.el);
    }
    if (state.s2Visible) {
      const s2 = r.s2 || {};
      const staticView = r.demo || state.restored;
      const kwSteps = state.steps.s2.filter((s) => /^s2-(expand|classify|finish)/.test(s.id));
      const dbReady = staticView || (kwSteps.length > 0 && kwSteps.every((s) => s.status === "done"));
      const hasDb = s2.clusters && s2.clusters.length && dbReady;
      kids.push(stepsCard("s2"));
      if (hasDb) kids.push(secConfig(r));
      if (s2.serp) kids.push(secSerp(r));
      if (hasDb) kids.push(secDb(r), secTop(r));
      if (s2.urlMap) kids.push(secMap(r), secEffort(r), secRoadmap(r), secKpis(r), secFinal(r));
      if (s2.urlMap && !state.s3Visible) {
        if (!state.f3) buildForm3();
        kids.push(state.f3.el);
      }
    }
    if (state.s3Visible && r.s3) {
      const s3 = r.s3;
      kids.push(stage3Banner(r), stepsCard("s3"), secS3Method(r), secS3Top(r));
      if (s3.topics.length && s3.cannibal) kids.push(secS3Topics(r), secS3Cannibal(r));
      if (s3.competitors.length) kids.push(secS3Competitors(r), secS3Gaps(r), secS3Recs(r), secS3Final(r));
    }
    kids.push(h("p", { class: "disclaimer" }, "Metrics marked Estimated are directional estimates written by Claude for keyword planning. They are not Ahrefs, Google Keyword Planner or Search Console data."));
    slot.replaceChildren(...kids.filter(Boolean));
    const jb = jumpBar();
    if (jb) slot.insertBefore(jb, slot.children[1] || null);
    updateNav();
  }

  /* ---------- running ---------- */
  function errorCopy(e) {
    const code = e && e.code;
    if (code === "invalid_shape") return "Claude's reply was missing part of this step (" + e.message + ") Try this step again.";
    const map = {
      not_granted: "Claude access was not allowed for this page. Allow it when asked, or open the sample report.",
      sampling_disabled: "Claude is not available for this account.",
      not_declared: "This page is not set up to use Claude.",
      capability_disabled: "Claude cannot be used in this view.",
      capability_removed: "This version of the app cannot read Claude's data replies. Update the app and reload.",
      session_expired: "Your Claude session expired. Sign in again, then try this step again.",
      invalid_json: "Claude's reply could not be read as a table. Try this step again.",
      empty_completion: "Claude returned nothing for this step. Try this step again.",
      refused: "Claude declined this step. Change the seed keyword or site description and start again.",
      prompt_too_large: "The request was too large for one call.",
      cancelled: "Stopped. Nothing from this step was kept.",
      upstream_error: "A temporary problem interrupted this step. Try this step again.",
    };
    if (code === "rate_limited") return e.reason === "usage_limit" ? "You have reached your Claude usage limit. Try this step again when it resets." : "Claude is busy or you have made too many requests. Wait a minute, then try this step again.";
    return map[code] || "Something went wrong with this step. Try it again.";
  }
  async function runSteps(stage, from) {
    const steps = state.steps[stage];
    for (let i = from; i < steps.length; i++) {
      const step = steps[i];
      if (step.status === "done") continue;
      step.status = "running"; step.error = ""; step.startedAt = Date.now(); step.chars = 0;
      state.running = { stage, index: i, ctl: null };
      renderReport();
      const ctl = new AbortController();
      state.running.ctl = ctl;
      try {
        const ask = (promptText) =>
          state.sample.json(promptText, {
            modelTier: "default", signal: ctl.signal,
            onText: ({ text }) => { step.chars = text.length; const n = $('[data-step="' + step.id + '"]'); if (n) n.textContent = liveText(step); },
          });
        await step.run({ ask, report: state.report, ctx: state.report.ctx });
        step.status = "done";
        step.seconds = Math.round((Date.now() - step.startedAt) / 1000);
      } catch (e) {
        step.status = e && e.code === "cancelled" ? "stopped" : "error";
        step.error = errorCopy(e);
        step.seconds = Math.round((Date.now() - step.startedAt) / 1000);
        if (e && ["not_granted", "sampling_disabled", "not_declared", "capability_disabled"].includes(e.code)) setClaude("unavailable");
        state.running = null;
        renderReport();
        return false;
      }
      state.running = null;
      renderReport();
    }
    persist();
    return true;
  }
  function stopRun() { if (state.running && state.running.ctl) state.running.ctl.abort(); }
  async function resume(stage) {
    const steps = state.steps[stage];
    const i = steps.findIndex((s) => s.status !== "done");
    if (i < 0) return;
    steps.forEach((s) => { if (s.status === "stopped" || s.status === "error") { s.status = "pending"; s.error = ""; } });
    await runSteps(stage, i);
  }
  setInterval(() => {
    if (!state.running) return;
    const step = state.steps[state.running.stage][state.running.index];
    const n = step && $('[data-step="' + step.id + '"]');
    if (n) n.textContent = liveText(step);
  }, 1000);

  /* ---------- starting a run ---------- */
  function newReport(ctx) {
    return { id: KE.uid(), demo: false, createdAt: new Date().toISOString(), ctx, csvInfo: null, s1: {}, s2: {} };
  }
  async function startRun(ctx) {
    await capsReady;
    if (!state.sample) {
      showIntakeError("Claude is not available in this view, so a live run cannot start. Open the sample report to see what the output looks like.");
      return;
    }
    state.report = newReport(ctx);
    state.steps = { s1: KE.pipeline.stage1Steps(ctx).map((s) => Object.assign(s, { status: "pending" })), s2: [], s3: [] };
    state.s2Visible = false; state.s3Visible = false; state.f3 = null; state.restored = false; state.csv = null; state.csvError = ""; state.f2 = null; state.sort = {};
    state.filters = { q: "", intent: "", priority: "", kd: "all", vol: "all" };
    renderReport();
    scrollToEl($("#report-slot"));
    const ok = await runSteps("s1", 0);
    if (ok) { renderReport(); scrollToEl($("#next-stage")); }
  }
  async function startStage2() {
    const r = state.report;
    if (!r) return;
    await capsReady;
    if (!r.demo && !state.sample) { toast("Claude is not available in this view."); return; }
    const useCsv = f2val("f2-source") === "csv" && state.csv;
    r.ctx.url = ($("#f2-url").value || "").trim().slice(0, 200);
    r.ctx.marketPriority = r.ctx.geography === "both" ? f2val("f2-priority") || "equal" : "equal";
    r.ctx.dataSource = useCsv ? "csv" : "estimated";
    state.s2Visible = true;
    if (r.demo) { renderReport(); scrollToEl($("#s2-config")); return; }
    r.csvInfo = useCsv ? Object.assign({ fileName: state.csv.fileName }, state.csv.info) : null;
    r.s2 = { clusters: useCsv ? [] : r.s1.clusters.map((c) => Object.assign({}, c, { keywords: c.keywords.slice() })) };
    state.steps.s2 = KE.pipeline.stage2Steps(r.ctx, r, useCsv ? state.csv : null).map((s) => Object.assign(s, { status: "pending" }));
    renderReport();
    scrollToEl($("#s2-progress"));
    const ok = await runSteps("s2", 0);
    if (ok) { renderReport(); scrollToEl($("#s2-config")); }
  }
  function openSample() {
    state.report = KE.buildSample();
    state.steps = { s1: [], s2: [], s3: [] };
    state.s2Visible = false; state.s3Visible = false; state.f3 = null; state.restored = false; state.f2 = null; state.sort = {};
    state.filters = { q: "", intent: "", priority: "", kd: "all", vol: "all" };
    renderReport();
    scrollToEl($("#report-slot"));
  }
  function newExploration() {
    stopRun();
    state.report = null; state.steps = { s1: [], s2: [], s3: [] }; state.s2Visible = false; state.s3Visible = false; state.f3 = null; state.restored = false; state.f2 = null;
    renderReport();
    scrollToEl($("#top"));
    const seed = $("#seed");
    if (seed) seed.focus({ preventScroll: true });
  }

  /* ---------- export ---------- */
  function currentCsv() {
    const r = state.report;
    const clusters = state.s2Visible && r.s2.clusters && r.s2.clusters.length ? r.s2.clusters : r.s1.clusters || [];
    return KE.keywordsToCsv(clusters);
  }
  async function downloadCsv() {
    if (!state.downloads) return;
    const slug = (state.report.ctx.seed || "keywords").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "keywords";
    try {
      await state.downloads.save({ filename: slug + "-keywords.csv", data: currentCsv() });
      toast("CSV saved");
    } catch (e) {
      if (!e || e.code !== "declined") toast("This view cannot save files. Use Copy CSV instead.");
    }
  }
  function copyCsv() { copyText(currentCsv()); }

  /* ---------- saved runs ---------- */
  function reportStage(r) {
    return r.s3 && r.s3.recommendations && r.s3.recommendations.length ? 3 : r.s2 && r.s2.urlMap ? 2 : r.s1 && r.s1.shortlist ? 1 : 0;
  }
  function persist() {
    const r = state.report;
    if (!r || r.demo) return;
    const stage = reportStage(r);
    if (!stage) return;
    const runs = store.get("ke:runs", []).filter((x) => x.id !== r.id);
    runs.unshift({ id: r.id, seed: r.ctx.seed, createdAt: r.createdAt, stage, report: r });
    while (runs.length > 6) runs.pop();
    let ok = store.set("ke:runs", runs);
    while (!ok && runs.length > 1) { runs.pop(); ok = store.set("ke:runs", runs); }
    renderSaved();
  }
  function openRun(id) {
    const run = store.get("ke:runs", []).find((x) => x.id === id);
    if (!run) return;
    state.report = run.report;
    state.steps = { s1: [], s2: [], s3: [] };
    state.s2Visible = run.stage >= 2; state.s3Visible = run.stage === 3; state.f3 = null; state.restored = true; state.f2 = null; state.sort = {};
    state.filters = { q: "", intent: "", priority: "", kd: "all", vol: "all" };
    renderReport();
    scrollToEl($("#report-slot"));
  }
  function deleteRun(id) {
    store.set("ke:runs", store.get("ke:runs", []).filter((x) => x.id !== id));
    renderSaved();
  }
  function renderSaved() {
    const slot = $("#saved-slot");
    const runs = store.get("ke:runs", []);
    if (!runs.length) { slot.hidden = true; slot.replaceChildren(); updateNav(); return; }
    slot.hidden = false;
    slot.replaceChildren(
      h("div", { class: "wrap" }, h("p", { class: "eyebrow" }, "Saved in this browser"), h("h2", {}, "Saved runs"),
        h("p", { class: "muted" }, "Opening a saved run uses none of your Claude usage."),
        h("ul", { class: "runs" }, runs.map((r) =>
          h("li", {}, h("div", {}, h("strong", {}, "“" + r.seed + "”"), h("span", { class: "muted" }, " · " + new Date(r.createdAt).toLocaleString() + " · " + (r.stage === 3 ? "All three stages" : r.stage === 2 ? "Stages 1 and 2" : "Stage 1 only"))),
            h("div", { class: "runs-actions" },
              h("button", { type: "button", class: "btn btn-secondary", onclick: () => openRun(r.id) }, "Open"),
              h("button", { type: "button", class: "btn btn-link", onclick: () => deleteRun(r.id) }, "Delete")))))));
    updateNav();
  }

  /* ---------- Claude availability ---------- */
  function setClaude(v) {
    state.claude = v;
    const el = $("#claude-status");
    if (!el) return;
    el.className = "status status-" + v;
    el.querySelector(".status-text").textContent = v === "ready" ? "Claude ready" : v === "unavailable" ? "Claude not available here" : "Checking Claude…";
  }
  const capsReady = (async function () {
    const use = window.claude && typeof window.claude.use === "function" ? window.claude.use.bind(window.claude) : null;
    const get = async (name) => { try { return use ? await use(name) : null; } catch (e) { return null; } };
    // Downloads resolve on their own clock; they must never hold up the Claude check.
    get("downloads").then((d) => { state.downloads = d; if (state.report) renderReport(); });
    state.sample = await get("sample");
    setClaude(state.sample ? "ready" : "unavailable");
    if (state.report) renderReport();
  })();

  /* ---------- intake form ---------- */
  function showIntakeError(msg) {
    const el = $("#intake-error");
    el.textContent = msg;
    el.hidden = !msg;
  }
  function buildIntake() {
    const p = state.prefs;
    // A group of radios. The last radio is "Other"; choosing it reveals a short text field, and
    // whatever is typed there becomes the value that goes to Claude, the report and the PDF.
    const group = (num, legend, name, labels, selected, word) => {
      const known = labels.includes(selected);
      const other = h("input", { type: "text", id: name + "-other", class: "input other-input", maxlength: "60", placeholder: "Describe your " + word + " in a few words", "aria-label": "Describe your " + word, value: known ? "" : selected, hidden: known });
      const sync = () => {
        const r = $("input[name='" + name + "']:checked");
        const on = !!r && r.value === KE.OTHER;
        other.hidden = !on;
        if (on) other.focus();
      };
      const radio = (value, label, checked) =>
        h("label", { class: "radio" }, h("input", { type: "radio", name, value, checked, onchange: sync }), h("span", { class: "radio-dot" }), h("span", { class: "radio-label" }, label));
      return h("fieldset", { class: "group" }, h("legend", {}, num + ". " + legend),
        h("div", { class: "opts opts-2" }, labels.map((l) => radio(l, l, l === selected)), radio(KE.OTHER, "Other", !known)),
        other);
    };
    const seed = h("input", { id: "seed", name: "seed", type: "text", class: "input input-lg", autocomplete: "off", spellcheck: "false", maxlength: "120", placeholder: "e.g. scale to thrive", "aria-describedby": "intake-error" });
    const about = h("textarea", { id: "about", class: "input", rows: "5", maxlength: "1200", "aria-label": "About your site" }, p.about);
    const form = h("form", { class: "intake", id: "intake", novalidate: true, onsubmit: onIntakeSubmit },
      h("label", { class: "group", for: "seed" }, h("span", { class: "legend-like" }, "1. Enter your seed keyword"), seed),
      h("fieldset", { class: "group" }, h("legend", {}, "2. Target geography"),
        h("div", { class: "opts" }, [["both", "India + Worldwide"], ["india", "India only"], ["world", "Worldwide only"]].map(([value, label]) =>
          h("label", { class: "radio" }, h("input", { type: "radio", name: "geo", value, checked: value === p.geography }), h("span", { class: "radio-dot" }), h("span", { class: "radio-label" }, label))))),
      group(3, "Website type", "type", KE.TYPES.map((t) => t.label), p.websiteType, "website type"),
      group(4, "Primary objective", "objective", KE.OBJECTIVES.map((o) => o.label), p.objective, "objective"),
      h("details", { class: "about" }, h("summary", {}, "About your site (optional)"),
        h("p", { class: "muted small" }, "Claude cannot look your site up. A few sentences about what it offers make the keywords far more relevant. This is prefilled for Scale to Thrive; edit it for any other site."), about),
      h("p", { class: "notice notice-error", id: "intake-error", role: "alert", hidden: true }),
      h("button", { type: "submit", class: "btn btn-primary btn-lg btn-block", id: "start" }, "Start Keyword Exploration", icon("arrow", 18)),
      h("p", { class: "muted small usage-note" }, "Stage 1 makes 3 calls to Claude on your account, one step at a time. You can stop at any step. Stage 2 only starts when you continue."));
    $("#intake-slot").replaceChildren(form);
  }
  function onIntakeSubmit(e) {
    e.preventDefault();
    const seed = ($("#seed").value || "").trim().replace(/\s+/g, " ");
    if (seed.length < 2) { showIntakeError("Enter a seed keyword of at least two characters."); $("#seed").focus(); return; }
    const val = (name) => { const r = $("input[name='" + name + "']:checked"); return r ? r.value : ""; };
    const choice = (name, word, fallback) => {
      const v = val(name);
      if (v !== KE.OTHER) return v || fallback;
      const t = cleanText($("#" + name + "-other").value, 60);
      if (t.length < 2) { showIntakeError("Describe your " + word + " in a few words, or pick one of the options."); $("#" + name + "-other").focus(); return null; }
      return t;
    };
    const websiteType = choice("type", "website type", "Educational website");
    if (websiteType === null) return;
    const objective = choice("objective", "objective", "Brand visibility");
    if (objective === null) return;
    showIntakeError("");
    const ctx = {
      seed, geography: val("geo") || "both", websiteType, objective,
      about: ($("#about").value || "").trim(), url: "", marketPriority: "equal", dataSource: "estimated",
    };
    state.prefs = { geography: ctx.geography, websiteType: ctx.websiteType, objective: ctx.objective, about: ctx.about };
    store.set("ke:prefs", state.prefs);
    startRun(ctx);
  }

  /* ---------- "what you get" preview ---------- */
  function buildPreview() {
    const sample = KE.buildSample();
    const all = KE.allKeywords(sample.s2.clusters);
    const pick = (names) => names.map((n) => all.find((k) => k.keyword === n)).filter(Boolean);
    const panels = [
      { id: "kw", label: "Keyword table", render: () => keywordTable("pv-kw", pick(["scale to thrive", "IT career roadmap for freshers", "IT training for freshers", "Python course for freshers", "Linux commands for beginners", "AWS S3 for beginners"])) },
      { id: "short", label: "Opportunity shortlist", render: () => simpleTable([
        { label: "Priority", num: true, render: (r, i) => i + 1 }, { label: "Keyword", key: "keyword" },
        { label: "KD estimate", num: true, render: (r) => h("span", { class: "kd kd-" + KE.kdLevel(r.kd) }, r.kd) },
        { label: "Volume potential", key: "volumePotential" }, { label: "Opportunity", render: (r) => pill(r.opportunity, "opp " + (r.opportunity === "High" ? "opp-high" : "opp-medium")) },
      ], sample.s1.shortlist.slice(0, 5), "Shortlist preview") },
      { id: "map", label: "URL map", render: () => simpleTable([{ label: "Proposed URL", render: (r) => h("code", {}, r.url) }, { label: "Primary keyword", key: "primary" }, { label: "Supporting keywords", key: "supporting" }], sample.s2.urlMap.slice(0, 5), "URL map preview") },
      { id: "road", label: "90-day roadmap", render: () => simpleTable([{ label: "Period", key: "period" }, { label: "Work", key: "work" }, { label: "Target", key: "target" }], sample.s2.roadmap, "Roadmap preview") },
    ];
    const body = h("div", { class: "preview-body", role: "tabpanel", id: "pv-panel" });
    const tabs = h("div", { class: "tabs", role: "tablist", "aria-label": "Report previews" });
    const select = (i, focus) => {
      Array.from(tabs.children).forEach((t, j) => { t.setAttribute("aria-selected", String(j === i)); t.tabIndex = j === i ? 0 : -1; });
      body.setAttribute("aria-labelledby", "pv-tab-" + panels[i].id);
      body.replaceChildren(panels[i].render());
      if (focus) tabs.children[i].focus();
    };
    panels.forEach((p, i) => tabs.append(h("button", {
      type: "button", role: "tab", id: "pv-tab-" + p.id, "aria-controls": "pv-panel", class: "tab",
      onclick: () => select(i),
      onkeydown: (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); select((i + 1) % panels.length, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); select((i + panels.length - 1) % panels.length, true); }
      },
    }, p.label)));
    select(0);
    $("#preview-slot").replaceChildren(tabs, h("div", { class: "preview-panel" }, body), h("p", { class: "muted small" }, "Sample data for “scale to thrive”: illustrative estimates, not real figures."));
  }

  /* ---------- page chrome ---------- */
  function updateNav() {
    const set = (id, on) => { const a = $('[data-nav="' + id + '"]'); if (a) a.hidden = !on; };
    set("report", !!state.report);
    set("saved", !$("#saved-slot").hidden);
  }
  function wire() {
    document.querySelectorAll("[data-scroll]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); scrollToEl($(a.getAttribute("data-scroll"))); }));
    document.querySelectorAll("[data-action='sample']").forEach((b) => b.addEventListener("click", openSample));
    document.querySelectorAll("[data-action='start']").forEach((b) => b.addEventListener("click", () => { scrollToEl($("#intake-card")); const s = $("#seed"); if (s) s.focus({ preventScroll: true }); }));
  }
  buildIntake();
  buildPreview();
  renderSaved();
  wire();
  setClaude("checking");
  // The sample report opens from a link too: index.html#sample
  if (location.hash === "#sample") openSample();
})();
