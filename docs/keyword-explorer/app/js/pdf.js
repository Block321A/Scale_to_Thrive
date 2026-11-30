/* pdf.js: the detailed PDF report, built in the browser with jsPDF and its autoTable plugin
   (both loaded from jsDelivr in index.html). Landscape A4 so the eleven keyword columns fit.
   Text is passed through sanitize() because the standard PDF fonts cover Latin-1 only. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  const ctor = () => (window.jspdf && window.jspdf.jsPDF) || null;
  const available = () => !!ctor();

  const COL = {
    text: [27, 29, 33], muted: [90, 96, 105], line: [223, 227, 233], head: [244, 246, 249], zebra: [250, 251, 252],
    accent: [15, 108, 189], good: [15, 123, 63], warn: [168, 90, 0], hard: [162, 67, 0], bad: [179, 38, 30],
  };
  function sanitize(v) {
    return String(v == null ? "" : v)
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/→/g, "->").replace(/↗/g, "")
      .replace(/[   ]/g, " ").replace(/−/g, "-")
      .replace(/[^\u0009\u000A -~¡-ÿ–—•]/g, "");
  }
  const S = sanitize;
  const kdColor = (kd) => ({ easy: COL.good, medium: COL.warn, hard: COL.hard, vhard: COL.bad }[KE.kdLevel(kd)] || COL.text);
  const rankColor = (r) => ({ Easy: COL.good, Medium: COL.warn, Hard: COL.hard, "Very hard": COL.bad }[r] || COL.text);
  const prioColor = (p) => ({ P1: COL.good, P2: COL.accent, P3: COL.warn, P4: COL.muted }[p] || COL.text);
  const riskColor = (r) => ({ High: COL.bad, Medium: COL.hard, "Low–Medium": COL.accent, Low: COL.muted }[r] || COL.text);

  function statusRows(report) {
    const fromFile = !!report.csvInfo && !!(report.s2 && report.s2.clusters && report.s2.clusters.length);
    const m = fromFile ? "Ahrefs export" : "Estimated";
    const rows = [
      ["Search volumes", m], ["Keyword Difficulty", m], ["CPC", m], ["Traffic potential", m],
      ["Keyword intent", "Analyst classified"], ["SERP opportunities", "Analyst classified"], ["Ranking difficulty", "Analyst classified"],
      ["Competitor positioning", "Claude's knowledge"], ["Actual ranking positions", "Not available"],
    ];
    if (report.s3) rows.splice(8, 0, ["Content gaps and recommendations", "Claude's knowledge"]);
    return rows;
  }

  async function build(report) {
    const JsPDF = ctor();
    if (!JsPDF) throw new Error("The PDF library did not load.");
    const doc = new JsPDF({ orientation: "landscape", unit: "pt", format: "a4", compress: true });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const M = 40, TOP = 54, BOT = 44, CW = W - 2 * M;
    let y = TOP;
    const ctx = report.ctx || {};
    const s1 = report.s1 || {}, s2 = report.s2 || {}, s3 = report.s3 || null;
    const when = new Date().toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    const fromFile = !!report.csvInfo;
    doc.setProperties({ title: "Keyword research report: " + S(ctx.seed), subject: "SEO keyword research", author: "Keyword Explorer", creator: "Keyword Explorer" });

    /* ---- layout helpers ---- */
    const newPage = () => { doc.addPage(); y = TOP; };
    const need = (h) => { if (y + h > H - BOT) newPage(); };
    const setText = (size, bold, color) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...(color || COL.text)); };
    function para(str, o) {
      o = o || {};
      const size = o.size || 9.5, lh = size * 1.38, indent = o.indent || 0;
      setText(size, o.bold, o.color);
      const lines = doc.splitTextToSize(S(str), (o.width || CW) - indent);
      for (const ln of lines) { need(lh); doc.text(ln, M + indent, y + size * 0.85); y += lh; }
      y += o.gap == null ? 6 : o.gap;
    }
    function section(eyebrow, title) {
      newPage();
      setText(8.5, true, COL.muted); doc.text(S(eyebrow).toUpperCase(), M, y + 8);
      setText(20, true, COL.text); doc.text(S(title), M, y + 32);
      doc.setDrawColor(...COL.accent); doc.setLineWidth(1.6); doc.line(M, y + 42, M + 36, y + 42);
      y += 60;
    }
    function sub(title) {
      need(70);
      setText(12, true, COL.text); doc.text(S(title), M, y + 11); y += 22;
    }
    function callout(label, str, color) {
      if (!str) return;
      setText(9.5, false, COL.text);
      const lines = doc.splitTextToSize(S(label + " " + str), CW - 20);
      const h = lines.length * 13.2 + 12;
      need(h + 4);
      doc.setFillColor(244, 246, 249); doc.rect(M, y, CW, h, "F");
      doc.setFillColor(...(color || COL.accent)); doc.rect(M, y, 3, h, "F");
      let yy = y + 6;
      setText(9.5, false, COL.text);
      for (const ln of lines) { doc.text(ln, M + 12, yy + 9); yy += 13.2; }
      y += h + 8;
    }
    function codeBlock(label, str) {
      if (!str) return;
      setText(8, true, COL.muted); need(16); doc.text(S(label).toUpperCase(), M, y + 8); y += 14;
      doc.setFont("courier", "normal"); doc.setFontSize(8.5);
      const lines = doc.splitTextToSize(S(str), CW - 20);
      const h = lines.length * 11.6 + 12;
      need(h + 4);
      doc.setFillColor(244, 246, 249); doc.rect(M, y, CW, h, "F");
      doc.setTextColor(...COL.text);
      let yy = y + 6;
      for (const ln of lines) { doc.text(ln, M + 10, yy + 8); yy += 11.6; }
      y += h + 10;
    }
    function table(head, body, opts) {
      opts = opts || {};
      need(60);
      const options = Object.assign({
        startY: y, head: [head], body: body, theme: "grid",
        margin: { left: M, right: M, top: TOP, bottom: BOT },
        styles: { font: "helvetica", fontSize: 8, cellPadding: { top: 3.5, bottom: 3.5, left: 4.5, right: 4.5 }, textColor: COL.text, lineColor: COL.line, lineWidth: 0.4, overflow: "linebreak", valign: "middle" },
        headStyles: { fillColor: COL.head, textColor: COL.muted, fontStyle: "bold", lineColor: COL.line },
        alternateRowStyles: { fillColor: COL.zebra },
      }, opts.at || {});
      if (typeof doc.autoTable === "function") doc.autoTable(options);
      else if (window.jspdf && typeof window.jspdf.autoTable === "function") window.jspdf.autoTable(doc, options);
      else throw new Error("The PDF table plugin did not load.");
      y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y) + (opts.gap == null ? 14 : opts.gap);
    }
    const kv = (rows) => table(["Setting", "Selection"], rows.map((r) => [S(r[0]), S(r[1])]), { at: { columnStyles: { 0: { cellWidth: 190, fontStyle: "bold" } } } });

    /* ---- keyword table (the nine requested columns plus score and priority) ---- */
    const KW_HEAD = ["Keyword", "Volume", "KD", "CPC", "Global Volume", "Traffic Potential", "Search Intent", "SERP Opportunities", "Ranking Difficulty", "Score", "Priority"];
    function keywordTable(list) {
      const body = list.map((k) => [k.keyword, KE.fmtNum(k.volume), KE.fmtNum(k.kd), KE.fmtCpc(k.cpc), KE.fmtNum(k.globalVolume), KE.fmtNum(k.trafficPotential), k.intent, k.serp.length ? k.serp.join(", ") : "None", k.rankingDifficulty, String(k.score), KE.priorityOf(k.score)].map(S));
      table(KW_HEAD, body, {
        at: {
          styles: { fontSize: 7.6, cellPadding: { top: 3, bottom: 3, left: 3.5, right: 3.5 }, textColor: COL.text, lineColor: COL.line, lineWidth: 0.4, overflow: "linebreak", valign: "middle", font: "helvetica" },
          columnStyles: {
            0: { cellWidth: 158, fontStyle: "bold" }, 1: { cellWidth: 50, halign: "right" }, 2: { cellWidth: 46, halign: "right" }, 3: { cellWidth: 68, halign: "right" },
            4: { cellWidth: 54, halign: "right" }, 5: { cellWidth: 56, halign: "right" }, 6: { cellWidth: 64 }, 7: { cellWidth: 124 }, 8: { cellWidth: 54 }, 9: { cellWidth: 32, halign: "right" }, 10: { cellWidth: 36, halign: "center" },
          },
          didParseCell: (d) => {
            if (d.section !== "body") return;
            const k = list[d.row.index];
            if (!k) return;
            if (d.column.index === 2) { d.cell.styles.textColor = kdColor(k.kd); d.cell.styles.fontStyle = "bold"; }
            if (d.column.index === 8) d.cell.styles.textColor = rankColor(k.rankingDifficulty);
            if (d.column.index === 10) { d.cell.styles.textColor = prioColor(KE.priorityOf(k.score)); d.cell.styles.fontStyle = "bold"; }
          },
        },
      });
    }

    /* ======== cover ======== */
    doc.setFillColor(47, 158, 108); doc.rect(0, 0, W / 3, 12, "F");
    doc.setFillColor(26, 147, 163); doc.rect(W / 3, 0, W / 3, 12, "F");
    doc.setFillColor(27, 108, 207); doc.rect((2 * W) / 3, 0, W / 3, 12, "F");
    setText(10, true, COL.muted); doc.text("KEYWORD EXPLORER  ·  SCALE TO THRIVE", M, 56);
    setText(32, true, COL.text); doc.text("Keyword research report", M, 100);
    setText(20, false, COL.accent); doc.text(S("“" + ctx.seed + "”"), M, 132);
    setText(10, false, COL.muted); doc.text(S("Prepared " + when + (report.demo ? "  ·  SAMPLE DATA" : "")), M, 152);
    y = 176;
    const all2 = KE.allKeywords(s2.clusters || []);
    const tiles = [
      [String(all2.length || KE.allKeywords(s1.clusters || []).length), "Keywords researched"],
      [String((s2.clusters && s2.clusters.length) || (s1.clusters && s1.clusters.length) || 0), "Keyword clusters"],
      [String(Math.min(15, all2.length) || "–"), "Initial priority targets"],
      [String(s3 ? s3.top.length : "–"), "Top targets in stage 3"],
    ];
    const tw = (CW - 3 * 14) / 4;
    tiles.forEach((t, i) => {
      const x = M + i * (tw + 14);
      doc.setDrawColor(...COL.line); doc.setLineWidth(0.8); doc.roundedRect(x, y, tw, 62, 5, 5, "S");
      setText(26, true, i < 2 ? COL.good : COL.text); doc.text(S(t[0]), x + 14, y + 33);
      setText(9, false, COL.muted); doc.text(S(t[1]), x + 14, y + 51);
    });
    y += 82;
    kv([
      ["Seed keyword", ctx.seed], ["Website category", ctx.websiteType], ["Market", KE.GEOGRAPHY[ctx.geography] || ""],
      ["Market priority", ctx.geography === "both" ? KE.MARKET_PRIORITY[ctx.marketPriority || "equal"] : "Not applicable"],
      ["Primary objective", ctx.objective], ["Website URL", ctx.url || "Not provided"],
      ["Data source", fromFile ? "Ahrefs export (" + report.csvInfo.fileName + ")" : "Research-based estimates written by Claude"],
      ["Strategy focus", s3 ? KE.FOCUS[s3.focus].label : "Not run"],
    ]);
    callout("About this data:", fromFile
      ? "Volume, KD, CPC, global volume and traffic potential come from the Ahrefs export you supplied. Intent, SERP opportunities, ranking difficulty, scores and every recommendation are Claude's assessment. Competitor information is written from Claude's knowledge, not a live review."
      : "Every metric in this report is a directional estimate written by Claude for keyword planning. It is not Ahrefs, Google Keyword Planner or Search Console data. Competitor information is written from Claude's knowledge, not a live review of pages. No ranking is promised.", COL.warn);

    /* ======== competitors ======== */
    if (s1.competitors && s1.competitors.length) {
      section("Stage 1 · Section 1", "Competitor landscape");
      para(s1.positioning);
      table(["Competitor category", "What they target", "SEO implication"], s1.competitors.map((c) => [c.category, c.targets, c.implication].map(S)));
      if (s1.examples && s1.examples.length) {
        sub("Examples");
        for (const e of s1.examples) para(e.name + ": " + e.detail, { indent: 10, gap: 3 });
        y += 4;
      }
      callout("Observation:", s1.observation, COL.good);
    }
    if (s2.serp && s2.serp.rows && s2.serp.rows.length) {
      sub("Market and SERP validation");
      table(["Organization", "Observed positioning", "Opportunity for you"], s2.serp.rows.map((r) => [r.organization, r.positioning, r.opportunity].map(S)));
      callout("Market insight:", s2.serp.insight);
    }
    if (s3 && s3.competitors && s3.competitors.length) {
      section("Stage 3 · Section 5", "Competitor profiles");
      para("Written from Claude's knowledge: no pages were reviewed, and this is not an Ahrefs Content Gap report or a top-10 results comparison. Check each link before relying on it.", { color: COL.muted, size: 9 });
      for (let i = 0; i < s3.competitors.length; i++) {
        const c = s3.competitors[i];
        setText(9.5, false, COL.text);
        const sumLines = doc.splitTextToSize(S(c.summary), CW - 70);
        const oppLines = doc.splitTextToSize(S("Opportunity: " + c.opportunity), CW - 70);
        const h = 24 + sumLines.length * 13 + oppLines.length * 13 + 22;
        need(Math.max(h, 70) + 6);
        try { doc.addImage(KE.logoSrc(c), "PNG", M, y + 2, 50, 50); } catch (e) { /* a logo that will not embed is left out */ }
        const x = M + 64;
        setText(11.5, true, c.website ? COL.accent : COL.text);
        const nm = S((i + 1) + ". " + c.name);
        if (c.website && /^https:\/\//.test(c.website)) doc.textWithLink(nm, x, y + 14, { url: c.website });
        else doc.text(nm, x, y + 14);
        setText(8.5, false, COL.muted);
        doc.text(c.website ? S(c.website) : "No link added", x, y + 26);
        let yy = y + 40;
        setText(9.5, false, COL.text);
        for (const ln of sumLines) { doc.text(ln, x, yy); yy += 13; }
        oppLines.forEach((ln, idx) => {
          if (idx === 0 && ln.startsWith("Opportunity:")) {
            doc.setFont("helvetica", "bold"); doc.text("Opportunity:", x, yy);
            const lw = doc.getTextWidth("Opportunity: ");
            doc.setFont("helvetica", "normal"); doc.text(ln.slice(12).trim(), x + lw, yy);
          } else { doc.setFont("helvetica", "normal"); doc.text(ln, x, yy); }
          yy += 13;
        });
        y = Math.max(yy, y + 62) + 8;
        doc.setDrawColor(...COL.line); doc.setLineWidth(0.5); doc.line(M, y - 4, W - M, y - 4);
      }
    }

    /* ======== keywords ======== */
    const clusters = s2.clusters && s2.clusters.length ? s2.clusters : s1.clusters || [];
    if (clusters.length) {
      section(s2.clusters && s2.clusters.length ? "Stage 2 · Section 2" : "Stage 1 · Section 2", "Keyword database by cluster");
      para(fromFile
        ? "Volume, KD, CPC, Global Volume and Traffic Potential are from your Ahrefs export. Search Intent, SERP Opportunities, Ranking Difficulty, Score and Priority are Claude's assessment."
        : "All figures are directional estimates. Volume is for your primary market; Global Volume includes India. Priority: P1 score 85–100 target first, P2 75–84 strong, P3 65–74 secondary, P4 below 65 longer term.", { size: 9, color: COL.muted });
      for (const c of clusters) {
        need(110);
        setText(12, true, COL.text); doc.text(S("Cluster " + c.id + ": " + c.title + "  (" + c.keywords.length + " keywords)"), M, y + 11); y += 20;
        keywordTable(c.keywords);
        callout(c.seoAction ? "SEO action:" : "Assessment:", c.seoAction || c.assessment, COL.good);
      }
    }

    /* ======== priorities ======== */
    if (s1.shortlist && s1.shortlist.length) {
      section("Priorities", "Opportunity shortlist and priority keywords");
      sub("Opportunity shortlist");
      table(["Priority", "Keyword", "KD estimate", "Volume potential", "Opportunity"], s1.shortlist.map((r, i) => [String(i + 1), r.keyword, r.kd, r.volumePotential, r.opportunity].map(S)),
        { at: { columnStyles: { 0: { cellWidth: 50, halign: "right" }, 2: { cellWidth: 80 }, 3: { cellWidth: 100 }, 4: { cellWidth: 90 } } } });
      para("Opportunity ratings are Claude's strategic assessments, not Ahrefs scores.", { size: 8.5, color: COL.muted });
      callout("Recommendation:", s1.shortlistNote);
    }
    if (all2.length) {
      sub("Final priority list: the 15 highest-scoring keywords");
      const urls = s2.urlMap || [];
      const top = all2.slice().sort((a, b) => b.score - a.score).slice(0, 15);
      table(["Rank", "Keyword", "Cluster", "Search Intent", "KD", "Score", "Priority", "Target page"], top.map((k, i) => {
        const hit = urls.find((u) => u.primary.toLowerCase() === k.keyword.toLowerCase() || u.supporting.toLowerCase() === k.keyword.toLowerCase());
        return [String(i + 1), k.keyword, k.clusterId + " · " + k.cluster, k.intent, KE.fmtNum(k.kd), String(k.score), KE.priorityOf(k.score), hit ? hit.url : "Not mapped"].map(S);
      }), { at: { columnStyles: { 0: { cellWidth: 36, halign: "right" }, 1: { fontStyle: "bold" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "center" } } } });
    }
    if (s3 && s3.top && s3.top.length) {
      sub("Stage 3: top " + s3.top.length + " keyword targets (" + KE.FOCUS[s3.focus].label + ")");
      table(["Criterion", "Target"], s3.method.map((r) => [S(r[0]), S(r[1])]), { at: { columnStyles: { 0: { cellWidth: 190, fontStyle: "bold" } } } });
      para("A low KD estimate does not guarantee an easy ranking. Google competition depends on the actual results page, domain authority, content quality, topical authority and search intent.", { size: 8.5, color: COL.muted });
      keywordTable(s3.top);
    }

    /* ======== structure and mapping ======== */
    if (s1.structure || s2.urlMap || (s3 && s3.topics && s3.topics.length)) {
      section("Site structure", "Page structure and keyword mapping");
      if (s1.structure) {
        sub("Cluster structure");
        para("Primary brand page: " + s1.structure.primary.title + ". " + s1.structure.primary.subtitle, { bold: true });
        table(["Cluster", "Scope"], s1.structure.clusters.map((c) => [c.title, c.scope].map(S)), { at: { columnStyles: { 0: { cellWidth: 200, fontStyle: "bold" } } } });
        para(s1.structure.note, { size: 9, color: COL.muted });
      }
      if (s2.urlMap && s2.urlMap.length) {
        sub("Recommended website keyword mapping");
        para("One primary page per search intent. These are proposed URL structures, not existing website pages.", { size: 9, color: COL.muted });
        table(["Proposed URL", "Primary keyword", "Supporting keywords"], s2.urlMap.map((r) => [r.url, r.primary, r.supporting].map(S)), { at: { columnStyles: { 0: { cellWidth: 190, font: "courier" } } } });
      }
      if (s3 && s3.topics && s3.topics.length) {
        sub("Parent topics and keyword clustering");
        table(["Parent topic", "Pages", "Primary keyword", "Secondary keywords", "Recommended content"], s3.topics.map((t) => [t.topic, t.pages, t.primary, t.secondary.join(", "), t.content].map(S)),
          { at: { columnStyles: { 0: { fontStyle: "bold", cellWidth: 110 }, 1: { cellWidth: 100 } } } });
      }
    }
    if (s3 && s3.cannibal) {
      section("Stage 3 · Section 4", "Keyword cannibalization analysis");
      para("Keyword cannibalization happens when several pages on the same website compete for essentially the same search intent.");
      table(["Page A", "Page B", "Risk", "Recommended action"], s3.cannibal.risks.map((r) => [r.a, r.b, r.risk, r.action].map(S)), {
        at: { columnStyles: { 2: { cellWidth: 70, fontStyle: "bold" } }, didParseCell: (d) => { if (d.section === "body" && d.column.index === 2) d.cell.styles.textColor = riskColor(s3.cannibal.risks[d.row.index].risk); } },
      });
      codeBlock("Proposed cannibalization control", s3.cannibal.control);
      para(s3.cannibal.note, { size: 8.5, color: COL.muted });
    }

    /* ======== content and targeting ======== */
    if (s1.contentPlan || s1.geo || (s2.effort)) {
      section("Content and targeting", "Content plan, geography and on-page priorities");
      if (s1.contentPlan && s1.contentPlan.length) {
        sub("Recommended content");
        table(["Content title", "Target keyword", "Search intent"], s1.contentPlan.map((r) => [r.title, r.keyword, r.intent].map(S)));
        para(s1.contentNote, { size: 9, color: COL.muted });
      }
      if (s1.geo) {
        sub("India vs worldwide strategy");
        const row = (g) => S(g.keywords.join("; ") + (g.recommended ? "\nRecommended: " + g.recommended : ""));
        table(["India targeting (primary)", "Worldwide targeting (secondary)"], [[row(s1.geo.india), row(s1.geo.worldwide)]]);
      }
      if (s2.effort) {
        sub("India and worldwide targeting effort");
        const e = s2.effort;
        table(["Market", "Share of content effort", "Focus"], [
          ["India SEO", e.india + "%", (e.indiaFocus || []).join(", ")], ["Worldwide SEO", e.worldwide + "%", (e.worldwideFocus || []).join(", ")],
        ].map((r) => r.map(S)));
        para("These percentages represent the proposed content effort, not expected traffic distribution. " + (e.note || ""), { size: 9, color: COL.muted });
      }
      if (s1.implementation && s1.implementation.length) {
        sub("SEO implementation priorities");
        table(["Activity", "Priority", "Purpose"], s1.implementation.map((r) => [r.activity, r.priority, r.purpose].map(S)));
        if (s1.seoTitle) codeBlock("Suggested homepage SEO title", s1.seoTitle);
        if (s1.metaDescription) codeBlock("Suggested meta description", s1.metaDescription);
      }
    }
    if (s3 && s3.gaps && s3.gaps.length) {
      sub("Content gaps to fill");
      table(["Topic", "Gap in competitor content", "What to publish"], s3.gaps.map((g) => [g.topic, g.gap, g.action].map(S)), { at: { columnStyles: { 0: { fontStyle: "bold", cellWidth: 130 } } } });
    }

    /* ======== roadmap and measurement ======== */
    if ((s2.roadmap && s2.roadmap.length) || (s2.kpis && s2.kpis.length)) {
      section("Plan", "90-day roadmap and measurement");
      if (s2.roadmap && s2.roadmap.length) {
        table(["Period", "Work", "Target"], s2.roadmap.map((r) => [r.period, r.work, r.target].map(S)), { at: { columnStyles: { 0: { cellWidth: 110, fontStyle: "bold" }, 2: { cellWidth: 110 } } } });
        para("This is a production plan, not a promise of rankings within 90 days.", { size: 8.5, color: COL.muted });
      }
      if (s2.kpis && s2.kpis.length) {
        sub("What should be measured");
        para("Once the website is live, track these indicators in Google Search Console and GA4.", { size: 9, color: COL.muted });
        table(["KPI", "What it tells you"], s2.kpis.map((r) => [r.kpi, r.tells].map(S)), { at: { columnStyles: { 0: { cellWidth: 200, fontStyle: "bold" } } } });
      }
    }

    /* ======== recommendations ======== */
    {
      const hasRecs = (s3 && s3.recommendations && s3.recommendations.length) || s2.recommendation || s1.strategicPoint;
      if (hasRecs) {
        section("Recommendations", "Final recommendations");
        if (s3 && s3.recommendations && s3.recommendations.length) {
          table(["#", "Recommendation", "Why and how", "When"], s3.recommendations.map((r, i) => [String(i + 1), r.title, r.detail, r.when].map(S)),
            { at: { columnStyles: { 0: { cellWidth: 26, halign: "right" }, 1: { fontStyle: "bold", cellWidth: 190 }, 3: { cellWidth: 90 } } } });
        }
        callout("My recommendation:", s2.recommendation, COL.good);
        callout("One strategic point:", s1.strategicPoint);
      }
    }

    /* ======== status ======== */
    section("Reliability", "Metric verification status");
    table(["Metric", "Status"], statusRows(report).map((r) => r.map(S)), { at: { columnStyles: { 0: { cellWidth: 260, fontStyle: "bold" } } } });
    para(fromFile
      ? "Metrics marked Ahrefs export come from the file you uploaded. Everything marked Analyst classified or Claude's knowledge is Claude's assessment and should be checked before it drives a decision."
      : "Metrics marked Estimated are directional estimates written by Claude. For measured volume, KD, CPC, global volume and traffic potential, upload an Ahrefs CSV export and run stage 2 again.", { color: COL.muted });

    /* ======== header and footer on every page ======== */
    const n = doc.getNumberOfPages();
    for (let p = 1; p <= n; p++) {
      doc.setPage(p);
      setText(8, false, COL.muted);
      if (p > 1) { doc.text(S("Keyword Explorer  ·  “" + ctx.seed + "”"), M, 28); doc.text(S(when), W - M, 28, { align: "right" }); doc.setDrawColor(...COL.line); doc.setLineWidth(0.5); doc.line(M, 34, W - M, 34); }
      doc.text(S(fromFile ? "Ahrefs export metrics. Assessments are by Claude." : "Estimates written by Claude. Not Ahrefs or Google data."), M, H - 22);
      doc.text("Page " + p + " of " + n, W - M, H - 22, { align: "right" });
    }
    return doc.output("blob");
  }

  KE.pdf = { available, build };
})();
