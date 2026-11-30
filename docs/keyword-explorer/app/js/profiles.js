/* profiles.js: what each website type and each primary objective changes in the research.
   Every option the form offers has a profile. The text here goes into the Claude prompts, and the
   objective profile also sets the Stage 3 methodology wording and the recommended strategy focus.
   "Other" (a short description typed by the viewer) falls back to the generic profiles. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  KE.OTHER = "__other__";

  /** guide: how people search on this kind of site. competitors: who to compare it with.
      plan: how the site should be organised. kpi: what to measure. */
  KE.TYPES = [
    {
      label: "Blog / Information website",
      guide: "Informational sites win on depth and topical coverage. Favour question, how-to and guide keywords, featured snippets and People Also Ask, and keep commercial terms to a minority.",
      competitors: "other blogs and publishers in the niche, reference sites and forums",
      plan: "content hubs with supporting articles, a clear internal-linking structure, evergreen refreshes and visible author credibility",
      kpi: "organic clicks to articles, engaged sessions, newsletter sign-ups and returning visitors",
    },
    {
      label: "Business website",
      guide: "Service-led sites need a mix of brand, service and problem-aware keywords: service pages, cost and comparison questions, and place modifiers if the business serves an area.",
      competitors: "direct competitors, directories and review sites",
      plan: "service pages, case studies, FAQs, trust signals and a contact path on every page",
      kpi: "enquiries, calls, form fills and branded impressions",
    },
    {
      label: "E-commerce website",
      guide: "Shops need category and product keywords with commercial and transactional intent (buy, price, best, vs) plus buying-guide content. Watch for filter and variant pages competing with each other.",
      competitors: "other retailers, marketplaces and comparison sites",
      plan: "category pages first, product pages with unique copy, buying guides, and rules for filters and variants",
      kpi: "organic revenue, product-page impressions, add-to-cart rate and category rankings",
    },
    {
      label: "Educational website",
      guide: "Learning sites do best with course, program, syllabus, career-path and for-beginners keywords, with informational tutorials feeding the program pages.",
      competitors: "training institutes, government bodies, universities and online course platforms",
      plan: "program and curriculum pages, learning roadmaps, project walkthroughs and career guidance",
      kpi: "enquiries or applications, branded impressions and tutorial-to-program click-through",
    },
    {
      label: "SaaS / software product",
      guide: "Software sites need problem-aware, use-case and comparison keywords (alternatives, X vs Y, best X for Y, pricing, integrations) as well as feature terms. How-to content supports sign-ups.",
      competitors: "direct software vendors, software review and comparison sites, and comparison blogs",
      plan: "feature and use-case pages, comparison and alternative pages, integration pages, a pricing page and a help-centre hub",
      kpi: "free-trial or demo sign-ups, product-page conversion and non-branded impressions",
    },
    {
      label: "Local business / services",
      guide: "Local sites live on service-plus-place keywords, near-me searches and Google Business Profile visibility. The Local pack matters more than the blue links, and search volume outside the served area is irrelevant.",
      competitors: "nearby competitors, map-pack listings and local directories",
      plan: "one page per service and per area served, a complete Business Profile, consistent name, address and phone details, reviews and local citations",
      kpi: "calls, direction requests, Business Profile views and local-pack rankings",
    },
    {
      label: "News / media publication",
      guide: "Publishers earn traffic from freshness and breadth: news and explainer keywords, Top stories, topic hubs and recurring evergreen guides. Volume and speed matter more than brand terms.",
      competitors: "other publishers, news aggregators and social platforms",
      plan: "topic hubs, evergreen explainers refreshed regularly, clear bylines and article structured data",
      kpi: "Top stories impressions, organic sessions, pages per session and returning readers",
    },
    {
      label: "Marketplace / directory",
      guide: "Marketplaces need category-plus-modifier landing pages (service in a city, product type) at scale, with strong rules against thin or duplicate listing pages.",
      competitors: "rival marketplaces, aggregators and directories",
      plan: "category and location landing pages, listing-page templates with unique content, pagination and duplicate-page controls",
      kpi: "indexed listing pages, impressions by category, enquiries per listing and supply-side sign-ups",
    },
    {
      label: "Non-profit / community",
      guide: "Cause sites combine awareness (informational), support and donation intent, with trust and local relevance: keywords about the cause, how to help, and impact.",
      competitors: "other non-profits, government bodies and donation platforms",
      plan: "campaign and cause pages, impact stories, volunteer and donation paths, and transparent reporting",
      kpi: "donations, volunteer sign-ups, newsletter sign-ups and branded impressions",
    },
  ];
  const GENERIC_TYPE = {
    label: "Other",
    guide: "Infer how people search for this kind of site from the description, and favour the keywords closest to what it offers.",
    competitors: "the organisations most people would compare this site with",
    plan: "a clear page for each offer, supporting articles and internal links",
    kpi: "organic clicks, impressions and the actions that matter most for this site",
  };

  /** guide: what the Score should reward. intent / relevance: the Stage 3 methodology wording.
      focus: the Stage 3 strategy focus recommended for this objective. kpi: what to measure. */
  KE.OBJECTIVES = [
    {
      label: "Organic traffic",
      guide: "Reward search volume and Traffic Potential, informational breadth and keywords where a featured snippet or People Also Ask is winnable. Accept head terms when the difficulty is reachable.",
      intent: "Informational and commercial", relevance: "Medium or higher", focus: "balanced",
      kpi: "organic clicks, non-branded impressions and average position",
    },
    {
      label: "Lead generation",
      guide: "Reward commercial and problem-aware keywords with a clear next step (enquire, request, compare). Favour reachable difficulty and relevant informational terms that lead to an enquiry.",
      intent: "Commercial, plus informational that leads to an enquiry", relevance: "High", focus: "lowkd",
      kpi: "enquiries, form fills and calls",
    },
    {
      label: "Conversions",
      guide: "Reward commercial and transactional keywords close to the decision (buy, price, apply, book, best X). Intent match matters more than volume.",
      intent: "Commercial and transactional", relevance: "High", focus: "lowkd",
      kpi: "conversion rate by landing page and assisted conversions",
    },
    {
      label: "Brand visibility",
      guide: "Reward brand and brand-adjacent keywords, plus topics where the brand can show expertise, even at low volume. Do not chase volume for its own sake.",
      intent: "Informational and relevant commercial", relevance: "High", focus: "lowkd",
      kpi: "branded impressions, branded clicks and non-branded impressions",
    },
    {
      label: "Sign-ups or enrolments",
      guide: "Reward program, course, plan or sign-up keywords (eligibility, fees, syllabus, duration, for beginners) with commercial intent, plus the brand terms people use before they apply.",
      intent: "Commercial and relevant informational", relevance: "High (program and sign-up fit)", focus: "lowkd",
      kpi: "enquiries or applications started, sign-up conversion rate and branded clicks",
    },
    {
      label: "Authority and topical coverage",
      guide: "Reward complete coverage of the topic: many specific informational questions and subtopics, supported by a few commercial pages. Breadth and internal-link potential beat any single keyword's volume.",
      intent: "Informational, with commercial support", relevance: "High topical fit", focus: "balanced",
      kpi: "non-branded impressions, number of ranking keywords and referring domains",
    },
    {
      label: "Local visibility",
      guide: "Reward service-plus-place and near-me keywords and anything that triggers the Local pack. Worldwide volume is irrelevant beyond the area served.",
      intent: "Local and commercial", relevance: "High (service and place)", focus: "lowkd",
      kpi: "calls, direction requests and Business Profile views",
    },
    {
      label: "Ad or affiliate revenue",
      guide: "Reward high-volume informational, comparison and best-X keywords with strong Traffic Potential and monetisable intent. Higher difficulty is acceptable where the volume justifies it.",
      intent: "Informational and comparison", relevance: "Medium or higher", focus: "volume",
      kpi: "organic sessions, ad or affiliate revenue per session and pages per session",
    },
  ];
  const GENERIC_OBJECTIVE = {
    label: "Other",
    guide: "Infer what success means for this site from the description, and favour the keywords that serve it.",
    intent: "Informational and commercial", relevance: "High", focus: "lowkd",
    kpi: "organic clicks, impressions and the actions that matter most for this site",
  };

  KE.typeProfile = (label) => KE.TYPES.find((t) => t.label === label) || GENERIC_TYPE;
  KE.objectiveProfile = (label) => KE.OBJECTIVES.find((o) => o.label === label) || GENERIC_OBJECTIVE;
  KE.isKnownType = (label) => KE.TYPES.some((t) => t.label === label);
  KE.isKnownObjective = (label) => KE.OBJECTIVES.some((o) => o.label === label);
})();
