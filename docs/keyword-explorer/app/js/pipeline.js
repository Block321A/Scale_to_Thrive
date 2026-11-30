/* pipeline.js: the Claude steps. Each step is one call to Claude that returns one JSON value,
   which is checked and merged into the report. Steps run one after another, on the viewer's
   explicit click, and are never retried automatically.

   A step is { id, title, detail, run({ ask, report, ctx }) }.
   `ask(prompt)` is supplied by app.js and resolves with parsed JSON. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  const str = (v) => String(v == null ? "" : v).trim();
  const list = (v) => (Array.isArray(v) ? v : []);
  function need(cond, message) {
    if (!cond) throw { code: "invalid_shape", message };
  }
  const clip = (s, n) => str(s).slice(0, n);

  /* ---------- prompt parts ---------- */
  const BASE = [
    "You are a senior SEO analyst preparing a keyword research report for a website owner.",
    "You cannot browse the web and have no access to Ahrefs, Google Keyword Planner or any live data, so every metric you give is a directional estimate. Never present an estimate as measured data, and never invent organisations or statistics.",
    "Reply with one JSON value in exactly the shape requested and nothing else.",
  ].join("\n");

  const KEYWORD_RULES = [
    "Every keyword object has these fields:",
    '- keyword: the phrase people type, lower case except proper nouns and acronyms.',
    '- volume: estimated monthly searches in the primary market, exactly one of "0–10", "10–100", "100–1K", "1K–10K", "10K–100K", "100K–1M".',
    "- globalVolume: estimated worldwide monthly searches including India, same bands, never lower than volume.",
    "- trafficPotential: estimated monthly organic visits the best page on this topic could earn, same bands.",
    '- kd: keyword difficulty as a 20-point range within 0–100, such as "30–50". Use "0–5" for brand terms of an unknown brand.',
    '- cpc: USD cost per click as a range with two decimals and no currency sign, such as "0.30–1.50".',
    "- intent: exactly one of Informational, Commercial, Transactional, Navigational.",
    '- serp: array of 0 to 3 items from ["Featured snippet","People Also Ask","Video","Image pack","Sitelinks","Top stories","Knowledge panel","Reviews","Local pack","Shopping"].',
    "- rankingDifficulty: exactly one of Easy, Medium, Hard, Very hard, judged for a new site of this type.",
    "- rankingNote: at most 12 words explaining rankingDifficulty.",
    "- score: integer 0–100, the strategic opportunity for THIS site. Weigh fit with the site's objective, achievable difficulty and intent match above raw volume. 85 and above means target first, 75–84 strong, 65–74 secondary, below 65 longer term.",
    "Use the en dash (–) in every range.",
  ].join("\n");

  function geoLine(ctx) {
    if (ctx.geography === "india") return "India only. volume is monthly searches in India; globalVolume is worldwide including India, shown for reference.";
    if (ctx.geography === "world") return "Worldwide only. volume and globalVolume are both worldwide monthly searches (same value).";
    return "India + Worldwide. volume is monthly searches in India; globalVolume is worldwide including India.";
  }
  function contextBlock(ctx) {
    const lines = [
      "Site context",
      "- Seed keyword: " + clip(ctx.seed, 120),
      "- Website type: " + ctx.websiteType,
      "- Primary objective: " + ctx.objective,
      "- Target geography: " + geoLine(ctx),
      "- What this kind of site needs: " + KE.typeProfile(ctx.websiteType).guide,
      "- What the objective rewards: " + KE.objectiveProfile(ctx.objective).guide,
    ];
    if (ctx.geography === "both") lines.push("- Market priority: " + KE.MARKET_PRIORITY[ctx.marketPriority || "equal"]);
    lines.push("- Website URL: " + (clip(ctx.url, 200) || "not provided"));
    lines.push("- About the site: " + (clip(ctx.about, 1200) || "not provided"));
    return lines.join("\n");
  }
  function prompt(id, ctx, parts) {
    return ["Step: " + id, BASE, contextBlock(ctx)].concat(parts).join("\n\n");
  }
  const compactKeywords = (clusters) =>
    clusters
      .map((c) => c.id + " – " + c.title + ": " + c.keywords.map((k) => k.keyword + " (kd " + k.kd + ", score " + k.score + ")").join("; "))
      .join("\n");

  /* ---------- Stage 1 ---------- */
  function stage1Steps(ctx) {
    return [
      {
        id: "s1-competitors",
        title: "Competitor landscape",
        detail: "Who competes for these searches and how they position themselves.",
        async run({ ask, report }) {
          const d = await ask(
            prompt("s1-competitors", ctx, [
              "Task: describe the competitive landscape this site faces in search. Name only organisations you are confident exist. Kinds of competitor to consider: " + KE.typeProfile(ctx.websiteType).competitors + ".",
              [
                "Shape:",
                '{"positioning": "<2 sentences on how the research should position this site, given its objective>",',
                ' "competitors": [{"category": "<kind of competitor>", "targets": "<what they target, short>", "implication": "<SEO implication, short>"}],  // exactly 3 items',
                ' "examples": [{"name": "<real organisation>", "detail": "<one sentence on how it positions itself>"}],  // 3 or 4 items',
                ' "observation": "<2 sentences: the differentiator this site should lean on>"}',
              ].join("\n"),
            ])
          );
          need(d && list(d.competitors).length, "The competitor table was empty.");
          report.s1.positioning = clip(d.positioning, 500);
          report.s1.competitors = d.competitors.slice(0, 5).map((c) => ({ category: clip(c.category, 120), targets: clip(c.targets, 160), implication: clip(c.implication, 200) }));
          report.s1.examples = list(d.examples).slice(0, 4).map((e) => ({ name: clip(e.name, 80), detail: clip(e.detail, 240) }));
          report.s1.observation = clip(d.observation, 500);
        },
      },
      {
        id: "s1-clusters",
        title: "Keyword clusters and metrics",
        detail: "Five clusters of six keywords, each with volume, KD, CPC, intent, SERP features and ranking difficulty.",
        async run({ ask, report }) {
          const d = await ask(
            prompt("s1-clusters", ctx, [
              [
                "Task: build exactly 5 keyword clusters labelled A to E with exactly 6 keywords each (30 in total, no duplicates).",
                "Cluster A: if the seed keyword looks like a brand or site name, make A the branded keywords built from it (name plus program, training, course, curriculum, reviews). Otherwise make A the head terms around the seed.",
                "Clusters B to E: the four most important topic themes for this site, taken from the site description and following how this kind of site is organised (" + KE.typeProfile(ctx.websiteType).plan + "). Use phrases real people search.",
                'Also give each cluster an "assessment": one sentence on how the owner should treat it.',
              ].join("\n"),
              KEYWORD_RULES,
              'Shape: {"clusters": [{"id": "A", "title": "<short cluster name>", "assessment": "<one sentence>", "keywords": [<keyword objects>]}]}',
            ])
          );
          need(d && list(d.clusters).length >= 3, "Claude returned fewer than three clusters.");
          const seen = new Set();
          const ids = ["A", "B", "C", "D", "E"];
          report.s1.clusters = d.clusters
            .slice(0, 5)
            .map((c, i) => ({
              id: ids[i],
              title: clip(c.title, 80) || "Cluster " + ids[i],
              assessment: clip(c.assessment, 300),
              keywords: list(c.keywords)
                .map((k) => KE.normalizeKeyword(k, "est"))
                .filter((k) => {
                  if (!k || seen.has(k.keyword.toLowerCase())) return false;
                  seen.add(k.keyword.toLowerCase());
                  return true;
                })
                .slice(0, 8),
            }))
            .filter((c) => c.keywords.length);
          need(report.s1.clusters.length >= 3, "Too few usable keywords came back.");
        },
      },
      {
        id: "s1-plan",
        title: "Shortlist, site structure and plan",
        detail: "Top 10 targets, page structure, content plan, India and worldwide split, and on-page priorities.",
        async run({ ask, report }) {
          const d = await ask(
            prompt("s1-plan", ctx, [
              "Researched keywords (cluster – title: keyword (kd, score)):\n" + compactKeywords(report.s1.clusters),
              [
                "Task: using these keywords, produce the following. Take every shortlist and content-plan keyword from the list above, and copy each kd exactly.",
                "- shortlist: exactly 10 items, best first, favouring achievable difficulty and fit with the objective over raw volume.",
                "- shortlistNote: one sentence on where to start.",
                "- structure: one primary page plus one tile per topic cluster, each with a one-line scope, and a note on landing pages and internal links. Shape it for this kind of site: " + KE.typeProfile(ctx.websiteType).plan + ".",
                "- contentPlan: exactly 10 pieces of content, each mapped to one target keyword with its search intent.",
                "- contentNote: one sentence on the quality bar for the content.",
                "- geo: five keywords and one recommendation for India, and the same for worldwide.",
                "- implementation: exactly 8 activities ordered Critical, High, Medium, each with a purpose, suited to this kind of site and to the objective.",
                "- seoTitle: a homepage title of at most 60 characters. metaDescription: at most 155 characters.",
                "- strategicPoint: one sentence warning against chasing volume that does not serve the objective.",
              ].join("\n"),
              [
                "Shape:",
                '{"shortlist": [{"keyword": "", "kd": "", "volumePotential": "Low|Low–Medium|Medium|Medium–High|High", "opportunity": "High|Medium"}],',
                ' "shortlistNote": "",',
                ' "structure": {"primary": {"title": "", "subtitle": ""}, "clusters": [{"title": "", "scope": ""}], "note": ""},',
                ' "contentPlan": [{"title": "", "keyword": "", "intent": "Informational|Commercial|Transactional|Navigational"}],',
                ' "contentNote": "",',
                ' "geo": {"india": {"keywords": [""], "recommended": ""}, "worldwide": {"keywords": [""], "recommended": ""}},',
                ' "implementation": [{"activity": "", "priority": "Critical|High|Medium", "purpose": ""}],',
                ' "seoTitle": "", "metaDescription": "", "strategicPoint": ""}',
              ].join("\n"),
            ])
          );
          need(d && list(d.shortlist).length && list(d.contentPlan).length && list(d.implementation).length && d.structure && d.geo, "The plan was missing a section.");
          const kdOf = new Map(KE.allKeywords(report.s1.clusters).map((k) => [k.keyword.toLowerCase(), k.kd]));
          const s1 = report.s1;
          s1.shortlist = d.shortlist.slice(0, 10).map((r) => ({
            keyword: clip(r.keyword, 120),
            kd: kdOf.get(str(r.keyword).toLowerCase()) || clip(r.kd, 20),
            volumePotential: clip(r.volumePotential, 20) || "Medium",
            opportunity: /^high/i.test(str(r.opportunity)) ? "High" : "Medium",
          }));
          s1.shortlistNote = clip(d.shortlistNote, 300);
          const st = d.structure;
          s1.structure = {
            primary: { title: clip(st.primary && st.primary.title, 80), subtitle: clip(st.primary && st.primary.subtitle, 160) },
            clusters: list(st.clusters).slice(0, 8).map((c) => ({ title: clip(c.title, 60), scope: clip(c.scope, 120) })),
            note: clip(st.note, 300),
          };
          s1.contentPlan = d.contentPlan.slice(0, 12).map((r) => ({ title: clip(r.title, 140), keyword: clip(r.keyword, 120), intent: KE.normalizeKeyword({ keyword: "x", intent: r.intent }).intent }));
          s1.contentNote = clip(d.contentNote, 300);
          const side = (g) => ({ keywords: list(g && g.keywords).slice(0, 6).map((k) => clip(k, 100)), recommended: clip(g && g.recommended, 240) });
          s1.geo = { india: side(d.geo.india), worldwide: side(d.geo.worldwide) };
          const prio = (p) => (/^crit/i.test(p) ? "Critical" : /^high/i.test(p) ? "High" : "Medium");
          s1.implementation = d.implementation.slice(0, 10).map((r) => ({ activity: clip(r.activity, 120), priority: prio(str(r.priority)), purpose: clip(r.purpose, 160) }));
          s1.seoTitle = clip(d.seoTitle, 90);
          s1.metaDescription = clip(d.metaDescription, 200);
          s1.strategicPoint = clip(d.strategicPoint, 320);
        },
      },
    ];
  }

  /* ---------- Stage 2 ---------- */
  const TARGET = (index) => (index === 0 ? 8 : 10); // keywords per cluster after expansion
  const NEW_CLUSTER_SIZE = 12;

  function serpStep(ctx) {
    return {
      id: "s2-serp",
      title: "Market and SERP validation",
      detail: "Who ranks for these searches. Written from Claude's knowledge, not a live search.",
      async run({ ask, report }) {
        const d = await ask(
          prompt("s2-serp", ctx, [
            "Task: from your own knowledge (you cannot browse), name 4 well-known organisations that compete for these searches (such as " + KE.typeProfile(ctx.websiteType).competitors + "), how each positions itself, and the opening that leaves for this site. Name only organisations you are confident exist. Then write a two-sentence market insight.",
            'Shape: {"rows": [{"organization": "", "positioning": "", "opportunity": ""}], "insight": ""}',
          ])
        );
        need(d && list(d.rows).length, "The validation table was empty.");
        report.s2.serp = {
          rows: d.rows.slice(0, 5).map((r) => ({ organization: clip(r.organization, 80), positioning: clip(r.positioning, 160), opportunity: clip(r.opportunity, 180) })),
          insight: clip(d.insight, 500),
        };
      },
    };
  }

  function expandStep(id, title, detail, clusterIds, newClusterId, ctx) {
    return {
      id, title, detail,
      async run({ ask, report }) {
        const clusters = report.s2.clusters;
        const targets = clusterIds.map((cid) => clusters.find((c) => c.id === cid)).filter(Boolean);
        const lines = targets.map((c) => {
          const add = Math.max(0, TARGET(clusters.indexOf(c)) - c.keywords.length);
          return c.id + " – " + c.title + " (add " + add + " new): existing = " + c.keywords.map((k) => k.keyword).join("; ");
        });
        const everything = KE.allKeywords(clusters).map((k) => k.keyword).join("; ");
        const d = await ask(
          prompt(id, ctx, [
            [
              "Stage 2 expands the Stage 1 keyword database. Keep every existing keyword as it is and add only NEW keywords that are not in this list of all keywords so far:",
              everything,
            ].join("\n"),
            "Clusters to expand:\n" + lines.join("\n"),
            newClusterId
              ? 'Also create one new cluster with id "' + newClusterId + '" holding ' + NEW_CLUSTER_SIZE + " keywords. Choose a theme the existing clusters do not cover (for example career roadmaps, projects, interview preparation or tools, whichever fits this site best) and give it a short title."
              : "",
            "For every cluster you return, include seoAction: one or two sentences telling the owner which page to build and how to use the cluster.",
            KEYWORD_RULES,
            'Shape: {"clusters": [{"id": "A", "title": "<only for the new cluster>", "seoAction": "", "keywords": [<keyword objects>]}]}',
          ].filter(Boolean))
        );
        need(d && list(d.clusters).length, "No clusters came back.");
        const before = KE.allKeywords(clusters).length;
        const have = new Set(KE.allKeywords(clusters).map((k) => k.keyword.toLowerCase()));
        for (const rc of d.clusters) {
          const cid = str(rc.id).toUpperCase();
          let target = clusters.find((c) => c.id === cid);
          if (!target && cid === newClusterId) {
            target = { id: cid, title: clip(rc.title, 80) || "More keywords", assessment: "", seoAction: "", keywords: [] };
            clusters.push(target);
          }
          if (!target) continue;
          if (rc.seoAction) target.seoAction = clip(rc.seoAction, 400);
          for (const raw of list(rc.keywords)) {
            const k = KE.normalizeKeyword(raw, "est");
            if (k && !have.has(k.keyword.toLowerCase())) {
              target.keywords.push(k);
              have.add(k.keyword.toLowerCase());
            }
          }
        }
        need(KE.allKeywords(clusters).length > before, "No new keywords were added.");
      },
    };
  }

  function classifySteps(ctx, csv) {
    const batches = [];
    for (let i = 0; i < csv.keywords.length; i += 60) batches.push(csv.keywords.slice(i, i + 60));
    return batches.map((rows, bi) => ({
      id: "s2-classify-" + (bi + 1),
      title: "Group your Ahrefs keywords (" + (bi + 1) + " of " + batches.length + ")",
      detail: "Claude groups " + rows.length + " exported keywords into clusters and adds intent, SERP features, ranking difficulty and a score. Your exported numbers stay as they are.",
      async run({ ask, report }) {
        const payload = rows.map((r, i) => {
          const o = { i, keyword: r.keyword };
          if (r.volume != null) o.volume = r.volume;
          if (r.kd != null) o.kd = r.kd;
          if (r.cpc != null) o.cpc = r.cpc;
          if (r.globalVolume != null) o.globalVolume = r.globalVolume;
          if (r.trafficPotential != null) o.trafficPotential = r.trafficPotential;
          if (r.intent) o.intent = r.intent;
          if (r.serp) o.serpFeatures = r.serp;
          return o;
        });
        const known = report.s2.clusters.map((c) => c.id + " – " + c.title).join("\n");
        const d = await ask(
          prompt("s2-classify-" + (bi + 1), ctx, [
            "These keywords come from the owner's Ahrefs export. Volume, kd, cpc, globalVolume and trafficPotential are measured data: do not repeat or change them. Return only what the export lacks.",
            bi === 0
              ? 'Group every keyword into at most 6 clusters labelled A to F and describe each in "clusters" (a short title and a seoAction of one or two sentences on the page to build).'
              : "Use these clusters and assign each keyword to the closest one:\n" + known,
            "Keywords:\n" + JSON.stringify(payload),
            [
              "For each keyword return: i (the number given), cluster (a letter), intent (Informational, Commercial, Transactional or Navigational; use the export's value when it gives one), serp (0 to 3 SERP features likely to show for it), rankingDifficulty (Easy, Medium, Hard or Very hard for a new site of this type), rankingNote (at most 12 words) and score (integer 0–100, the strategic opportunity for this site: weigh fit with the objective, achievable KD and intent match above raw volume).",
              'Shape: {"clusters": [{"id": "A", "title": "", "seoAction": ""}], "keywords": [{"i": 0, "cluster": "A", "intent": "", "serp": [], "rankingDifficulty": "", "rankingNote": "", "score": 0}]}',
            ].join("\n"),
          ])
        );
        need(d && list(d.keywords).length, "No classified keywords came back.");
        const clusters = report.s2.clusters;
        for (const c of list(d.clusters)) {
          const cid = str(c.id).toUpperCase().slice(0, 1);
          if (!cid || clusters.some((x) => x.id === cid)) continue;
          clusters.push({ id: cid, title: clip(c.title, 80) || "Cluster " + cid, assessment: "", seoAction: clip(c.seoAction, 400), keywords: [] });
        }
        for (const a of d.keywords) {
          const row = rows[Number(a.i)];
          if (!row) continue;
          let cid = str(a.cluster).toUpperCase().slice(0, 1);
          let cl = clusters.find((x) => x.id === cid) || clusters[0];
          if (!cl) {
            cl = { id: "A", title: "Keywords", assessment: "", seoAction: "", keywords: [] };
            clusters.push(cl);
          }
          const k = KE.normalizeKeyword(
            {
              keyword: row.keyword, volume: row.volume, kd: row.kd, cpc: row.cpc, globalVolume: row.globalVolume, trafficPotential: row.trafficPotential,
              intent: row.intent || a.intent, serp: row.serp || a.serp, rankingDifficulty: a.rankingDifficulty, rankingNote: a.rankingNote, score: a.score,
            },
            "csv"
          );
          if (k) cl.keywords.push(k);
        }
        need(clusters.some((c) => c.keywords.length), "No keywords were kept.");
      },
    }));
  }

  /** After the classify steps: keep the 60 best by score and put clusters in order. */
  function finishCsvClusters(report) {
    const all = KE.allKeywords(report.s2.clusters).sort((a, b) => b.score - a.score).slice(0, 60);
    const keep = new Set(all.map((k) => k.keyword.toLowerCase()));
    for (const c of report.s2.clusters) c.keywords = c.keywords.filter((k) => keep.has(k.keyword.toLowerCase()));
    report.s2.clusters = report.s2.clusters.filter((c) => c.keywords.length).sort((a, b) => a.id.localeCompare(b.id));
  }

  function planStep(ctx) {
    return {
      id: "s2-plan",
      title: "URL map, roadmap and measurement",
      detail: "Which page targets which keyword, a 90-day plan, what to track, and a recommendation.",
      async run({ ask, report }) {
        const rows = KE.allKeywords(report.s2.clusters)
          .map((k) => k.clusterId + " | " + k.keyword + " | " + k.intent + " | score " + k.score)
          .join("\n");
        const d = await ask(
          prompt("s2-plan", ctx, [
            "Keyword database (cluster | keyword | intent | score):\n" + rows,
            [
              "Task: using only keywords from this database:",
              "- urlMap: 9 proposed pages. Each has a url path (lower case, hyphens, leading and trailing slash), one primary keyword (one primary page per search intent, no keyword used twice) and one supporting keyword. The first page is the home page \"/\". These are proposals, not existing pages.",
              "- effort: for India and for worldwide, 4 short focus areas each (indiaFocus, worldwideFocus), plus a one-sentence note against duplicate country pages.",
              '- roadmap: exactly 6 rows covering days 1 to 90 in 15-day periods, written like "Days 1–15", each with the work and a target such as "2 pages", "5 articles" or "Optimization".',
              "- kpis: exactly 8 indicators the owner can track in Google Search Console, GA4 or Business Profile, each with what it tells them. They must suit the objective and the kind of site, for example " + KE.objectiveProfile(ctx.objective).kpi + "; " + KE.typeProfile(ctx.websiteType).kpi + ".",
              "- recommendation: 3 or 4 sentences on what to publish first and what to hold off on, given the objective and the kind of site.",
            ].join("\n"),
            [
              "Shape:",
              '{"urlMap": [{"url": "/", "primary": "", "supporting": ""}],',
              ' "effort": {"indiaFocus": [""], "worldwideFocus": [""], "note": ""},',
              ' "roadmap": [{"period": "Days 1–15", "work": "", "target": ""}],',
              ' "kpis": [{"kpi": "", "tells": ""}],',
              ' "recommendation": ""}',
            ].join("\n"),
          ])
        );
        need(d && list(d.urlMap).length && list(d.roadmap).length >= 3 && list(d.kpis).length >= 3, "The plan was missing a section.");
        const s2 = report.s2;
        s2.urlMap = d.urlMap.slice(0, 12).map((r) => ({ url: clip(r.url, 80), primary: clip(r.primary, 120), supporting: clip(r.supporting, 120) }));
        const split = KE.effortSplit(ctx);
        const e = d.effort || {};
        s2.effort = {
          india: split.india, worldwide: split.worldwide,
          indiaFocus: list(e.indiaFocus).slice(0, 5).map((x) => clip(x, 60)),
          worldwideFocus: list(e.worldwideFocus).slice(0, 5).map((x) => clip(x, 60)),
          note: clip(e.note, 300),
        };
        s2.roadmap = d.roadmap.slice(0, 8).map((r) => ({ period: clip(r.period, 30), work: clip(r.work, 160), target: clip(r.target, 40) }));
        s2.kpis = d.kpis.slice(0, 10).map((r) => ({ kpi: clip(r.kpi, 60), tells: clip(r.tells, 160) }));
        s2.recommendation = clip(d.recommendation, 700);
      },
    };
  }

  /** The India / worldwide effort split follows the form answers, not Claude. */
  KE.effortSplit = function (ctx) {
    if (ctx.geography === "india") return { india: 100, worldwide: 0 };
    if (ctx.geography === "world") return { india: 0, worldwide: 100 };
    if (ctx.marketPriority === "india") return { india: 70, worldwide: 30 };
    if (ctx.marketPriority === "world") return { india: 30, worldwide: 70 };
    return { india: 50, worldwide: 50 };
  };

  function stage2Steps(ctx, report, csv) {
    const steps = [serpStep(ctx)];
    if (csv) {
      steps.push(...classifySteps(ctx, csv));
      steps.push({
        id: "s2-finish-csv", title: "Keep the 60 best keywords", detail: "Done in the page, no Claude call.", local: true,
        async run({ report: r }) { finishCsvClusters(r); r.s2.csvTotal = csv.info.totalRows; },
      });
    } else {
      const n = report.s1.clusters.length;
      const half = Math.ceil(n / 2);
      const ids = report.s1.clusters.map((c) => c.id);
      steps.push(
        expandStep("s2-expand-1", "Expand the database (1 of 2)", "Adds new keywords to the first clusters.", ids.slice(0, half), null, ctx),
        expandStep("s2-expand-2", "Expand the database (2 of 2)", "Adds keywords to the rest and creates a sixth cluster.", ids.slice(half), String.fromCharCode(65 + n), ctx)
      );
    }
    steps.push(planStep(ctx));
    return steps;
  }

  /* ---------- Stage 3 ---------- */
  const FOCUS = {
    lowkd: { label: "Low-KD first", kdLimit: 35, sort: "score" },
    volume: { label: "Volume first", kdLimit: 55, sort: "volume" },
    balanced: { label: "Balanced", kdLimit: 45, sort: "score" },
  };
  KE.FOCUS = FOCUS;

  /** The top 20 and the methodology table are calculated in the page from the stage 2 database. */
  const PER_CLUSTER = 5;
  function selectTop(report, focus) {
    const f = FOCUS[focus] || FOCUS.lowkd;
    const all = KE.allKeywords(report.s2.clusters);
    let limit = f.kdLimit;
    let ordered = [];
    const order = f.sort === "volume"
      ? (a, b) => KE.sortValue(b.volume) - KE.sortValue(a.volume) || b.score - a.score
      : (a, b) => b.score - a.score || KE.sortValue(a.kd) - KE.sortValue(b.kd);
    for (;;) {
      ordered = all.filter((k) => { const v = KE.sortValue(k.kd); return v >= 0 && v <= limit; }).sort(order);
      // No cluster may fill more than PER_CLUSTER places, so one theme cannot crowd out the rest.
      const used = {}, top = [], rest = [];
      for (const k of ordered) {
        used[k.clusterId] = (used[k.clusterId] || 0) + 1;
        (used[k.clusterId] <= PER_CLUSTER ? top : rest).push(k);
      }
      if (top.length >= 20 || limit >= 100) { ordered = top.concat(rest); break; }
      limit += 5;
    }
    return { top: ordered.slice(0, 20), limit, relaxed: limit > f.kdLimit };
  }
  function methodology(ctx, focus, limit, relaxed) {
    const f = FOCUS[focus] || FOCUS.lowkd;
    const obj = KE.objectiveProfile(ctx.objective);
    const kd = relaxed ? "0–" + limit + " (raised from " + f.kdLimit + " to reach 20 keywords)" : focus === "lowkd" ? "0–" + limit + " initially" : "0–" + limit;
    const geo = KE.GEOGRAPHY[ctx.geography];
    const spread = ["Cluster spread", "At most 5 keywords per cluster"];
    if (focus === "volume") return [["Estimated KD", kd], ["Search volume", "Highest volume first within the KD limit"], ["Search intent", obj.intent], ["Brand relevance", obj.relevance], ["Competition", "Accept established results pages where the page can win a feature"], spread, ["Geography", geo]];
    if (focus === "balanced") return [["Estimated KD", kd], ["Search volume", "Any volume"], ["Search intent", obj.intent], ["Brand relevance", obj.relevance], ["Competition", "Mix specific queries with a few head terms"], spread, ["Geography", geo]];
    return [["Estimated KD", kd], ["Search volume", "Any volume, including long-tail"], ["Search intent", obj.intent], ["Brand relevance", obj.relevance], ["Competition", "Prefer specific, underserved queries"], spread, ["Geography", geo]];
  }
  /** Build report.s3 up to the parts that need no Claude call. */
  KE.stage3 = {
    start(report, focus) {
      const sel = selectTop(report, focus);
      report.s3 = {
        focus, top: sel.top, kdLimit: sel.limit,
        method: methodology(report.ctx, focus, sel.limit, sel.relaxed),
        topics: [], cannibal: null, competitors: [], gaps: [], recommendations: [],
      };
      return report.s3;
    },
  };
  const safeUrl = (u) => { const s = str(u); return /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s"<>]*)?$/i.test(s) && s.length <= 200 ? s : ""; };
  const canonRisk = (r) => {
    const s = str(r).toLowerCase();
    if (/low.{0,3}med|med.{0,3}low/.test(s)) return "Low–Medium";
    if (s.startsWith("high")) return "High";
    if (s.startsWith("med")) return "Medium";
    return "Low";
  };

  function stage3Steps(ctx) {
    const topList = (report) => report.s3.top.map((k) => k.keyword + " | " + k.intent + " | kd " + k.kd + " | score " + k.score).join("\n");
    return [
      {
        id: "s3-topics",
        title: "Parent topics and cannibalization",
        detail: "Groups the top 20 into six parent topics with one primary keyword each, then checks which proposed pages could compete.",
        async run({ ask, report }) {
          const urls = (report.s2.urlMap || []).map((u) => u.url + " targets " + u.primary).join("\n");
          const d = await ask(
            prompt("s3-topics", ctx, [
              "Strategy focus: " + FOCUS[report.s3.focus].label + ".\nTop 20 keywords (keyword | intent | kd | score):\n" + topList(report),
              urls ? "Proposed pages from stage 2 (url targets primary keyword):\n" + urls : "",
              [
                "Task: using only keywords from the top 20 list:",
                "- topics: exactly 6 parent topics covering all 20 keywords. Each has a topic name, one primary keyword, 1 to 4 secondary keywords that support it (a secondary keyword should not automatically get its own page), the recommended content (for example Brand landing page), and pages (for example One landing page, or One core landing page).",
                "- risks: 6 to 8 pairs of proposed pages that could compete for the same search intent. Each has pageA, pageB, risk (High, Medium, Low–Medium or Low) and a recommended action.",
                "- control: plain text, 6 to 9 short lines, a checklist the owner can keep to stop pages competing (one primary keyword per URL, and so on).",
                "- note: one sentence saying these checks are made between proposed pages, not on an existing site.",
              ].join("\n"),
              'Shape: {"topics": [{"topic": "", "primary": "", "secondary": [""], "content": "", "pages": ""}], "risks": [{"pageA": "", "pageB": "", "risk": "", "action": ""}], "control": "", "note": ""}',
            ].filter(Boolean))
          );
          need(d && list(d.topics).length >= 3 && list(d.risks).length >= 3, "The topic map was missing a section.");
          report.s3.topics = d.topics.slice(0, 8).map((t) => ({
            topic: clip(t.topic, 80), primary: clip(t.primary, 120),
            secondary: list(t.secondary).slice(0, 6).map((x) => clip(x, 100)),
            content: clip(t.content, 80), pages: clip(t.pages, 40) || "One landing page",
          }));
          report.s3.cannibal = {
            risks: d.risks.slice(0, 10).map((r) => ({ a: clip(r.pageA, 100), b: clip(r.pageB, 100), risk: canonRisk(r.risk), action: clip(r.action, 160) })),
            control: str(d.control).slice(0, 1400),
            note: clip(d.note, 300),
          };
        },
      },
      {
        id: "s3-competitors",
        title: "Competitors, content gaps and recommendations",
        detail: "Four competing organisations with a link, content gaps to fill, and the final recommendations. Written from Claude's knowledge.",
        async run({ ask, report }) {
          const topics = report.s3.topics.map((t) => t.topic + ": " + t.primary).join("\n");
          const d = await ask(
            prompt("s3-competitors", ctx, [
              "Top 20 keywords (keyword | intent | kd | score):\n" + topList(report),
              "Parent topics (topic: primary keyword):\n" + topics,
              [
                "Task: from your own knowledge (you cannot browse and have reviewed no pages):",
                "- competitors: exactly 4 organisations that compete for these keywords (such as " + KE.typeProfile(ctx.websiteType).competitors + "). Name only organisations you are confident exist and operate in this area. Each has: name; website (the organisation's main https address only if you are certain of it, otherwise an empty string); summary (one sentence on the kind of content such an organisation typically publishes); opportunity (one or two sentences on how this site can differentiate).",
                "- gaps: exactly 5 content gaps between what these competitors typically publish and what this site could publish. Each has topic, gap and action (the page or article to publish).",
                '- recommendations: exactly 6 final recommendations in priority order. Each has a title, detail (one or two sentences) and when (for example "Days 1–15").',
              ].join("\n"),
              'Shape: {"competitors": [{"name": "", "website": "", "summary": "", "opportunity": ""}], "gaps": [{"topic": "", "gap": "", "action": ""}], "recommendations": [{"title": "", "detail": "", "when": ""}]}',
            ])
          );
          need(d && list(d.competitors).length >= 2 && list(d.gaps).length >= 2 && list(d.recommendations).length >= 3, "The competitor analysis was missing a section.");
          report.s3.competitors = d.competitors.slice(0, 6).map((c) => ({
            id: KE.uid(), name: clip(c.name, 80), website: safeUrl(c.website), summary: clip(c.summary, 300), opportunity: clip(c.opportunity, 360), logo: "",
          })).filter((c) => c.name);
          report.s3.gaps = d.gaps.slice(0, 8).map((g) => ({ topic: clip(g.topic, 100), gap: clip(g.gap, 240), action: clip(g.action, 240) }));
          report.s3.recommendations = d.recommendations.slice(0, 8).map((r) => ({ title: clip(r.title, 120), detail: clip(r.detail, 320), when: clip(r.when, 40) }));
        },
      },
    ];
  }
  KE.safeUrl = safeUrl;

  KE.pipeline = { stage1Steps, stage2Steps, stage3Steps };
})();
