/* sample-data.js: the sample report shown by "View sample report" and in the "What you get" preview.
   Every number here is an illustrative estimate written for the seed "scale to thrive".
   It is not Ahrefs or Google data, and loading it never calls Claude. */
(function () {
  "use strict";
  const KE = (window.KE = window.KE || {});

  const INTENT = { N: "Navigational", C: "Commercial", I: "Informational", T: "Transactional" };
  const SERP = { FS: "Featured snippet", PAA: "People Also Ask", V: "Video", IP: "Image pack", SL: "Sitelinks", R: "Reviews", KP: "Knowledge panel" };
  // [keyword, volume, kd, cpc, globalVolume, trafficPotential, intent, serp, rankingDifficulty, score, note?]
  const kw = (t) =>
    KE.normalizeKeyword(
      {
        keyword: t[0], volume: t[1], kd: t[2], cpc: t[3], globalVolume: t[4], trafficPotential: t[5],
        intent: INTENT[t[6]], serp: t[7] ? t[7].split(",").map((a) => SERP[a]) : [],
        rankingDifficulty: t[8], score: t[9], rankingNote: t[10] || "",
      },
      "est"
    );

  const CLUSTERS = [
    {
      id: "A", title: "Brand keywords", stage1: 6,
      assessment: "These are brand-protection keywords, not your primary traffic generators. Their search volume could be zero until the brand develops recognition.",
      seoAction: "Build one authoritative brand landing page that answers what the program is, who it is for, what students learn, how it works and what career pathways it supports. Do not create eight thin pages for these variations. They belong on one strong branded page.",
      rows: [
        ["scale to thrive", "0–10", "0–5", "0.05–0.30", "0–10", "0–10", "N", "SL", "Easy", 95, "Brand term: page one is yours to own"],
        ["scale to thrive program", "0–10", "0–5", "0.05–0.30", "0–10", "0–10", "N", "SL", "Easy", 94],
        ["scale to thrive training", "0–10", "0–5", "0.10–0.50", "0–10", "0–10", "C", "", "Easy", 93],
        ["scale to thrive course", "0–10", "0–5", "0.10–0.50", "0–10", "0–10", "C", "", "Easy", 91],
        ["scale to thrive IT program", "0–10", "0–5", "0.10–0.50", "0–10", "0–10", "C", "", "Easy", 92],
        ["scale to thrive for freshers", "0–10", "0–5", "0.10–0.50", "0–10", "0–10", "C", "", "Easy", 90],
        ["scale to thrive curriculum", "0–10", "0–5", "0.05–0.30", "0–10", "0–10", "I", "", "Easy", 86],
        ["scale to thrive reviews", "0–10", "0–10", "0.05–0.50", "0–10", "0–10", "I", "R", "Easy", 84],
      ],
    },
    {
      id: "B", title: "IT training and fresher career keywords", stage1: 6,
      assessment: "The core commercial cluster. Several phrases have modest volume but low difficulty, so a focused landing page can compete.",
      seoAction: "Create a dedicated landing page around IT training for freshers. Supporting articles should cover career roadmaps, non-IT graduate pathways and industry readiness.",
      rows: [
        ["IT training for freshers", "100–1K", "30–45", "0.30–2.00", "1K–10K", "100–1K", "C", "PAA,V", "Medium", 82, "Training institutes rank; thin pages can still compete"],
        ["job oriented courses for freshers", "1K–10K", "40–60", "0.50–2.50", "1K–10K", "1K–10K", "C", "PAA", "Hard", 72],
        ["IT skills for freshers", "1K–10K", "40–60", "0.20–1.50", "10K–100K", "1K–10K", "I", "FS,PAA", "Hard", 78],
        ["industry ready training for freshers", "10–100", "20–35", "0.30–1.50", "100–1K", "10–100", "C", "PAA", "Easy", 86],
        ["practical IT training for freshers", "10–100", "20–35", "0.30–1.50", "100–1K", "10–100", "C", "PAA", "Easy", 88],
        ["technical training for graduates", "100–1K", "30–45", "0.30–1.50", "1K–10K", "100–1K", "C", "PAA", "Medium", 79],
        ["IT career roadmap for freshers", "100–1K", "25–40", "0.10–1.00", "1K–10K", "100–1K", "I", "FS,PAA,V", "Medium", 85],
        ["IT courses after graduation", "1K–10K", "40–60", "0.50–2.50", "1K–10K", "1K–10K", "C", "PAA", "Hard", 72],
        ["IT course for non-IT graduates", "100–1K", "25–40", "0.30–1.50", "1K–10K", "100–1K", "C", "PAA", "Medium", 87],
        ["employability skills for graduates", "100–1K", "35–50", "0.20–1.50", "1K–10K", "100–1K", "I", "FS,PAA", "Medium", 77],
      ],
    },
    {
      id: "C", title: "Python training keywords", stage1: 6,
      assessment: "High-volume head terms are crowded. The fresher and project-based variants are the realistic entry points.",
      seoAction: "Give Python training its own landing page for freshers. Publish practical project walkthroughs as supporting articles and link each one back to that page.",
      rows: [
        ["Python course for beginners", "1K–10K", "45–65", "0.60–2.50", "10K–100K", "1K–10K", "C", "PAA,V", "Hard", 62],
        ["Python course for freshers", "100–1K", "30–50", "0.50–2.00", "1K–10K", "100–1K", "C", "PAA", "Medium", 80],
        ["Python training for beginners", "1K–10K", "45–65", "0.50–2.20", "10K–100K", "1K–10K", "C", "PAA", "Hard", 64],
        ["Python programming for freshers", "100–1K", "30–50", "0.30–1.50", "1K–10K", "100–1K", "I", "FS,PAA", "Medium", 76],
        ["Python automation course", "100–1K", "35–55", "0.50–2.00", "1K–10K", "100–1K", "C", "PAA,V", "Medium", 77],
        ["Python practical projects for beginners", "100–1K", "25–45", "0.20–1.20", "1K–10K", "1K–10K", "I", "FS,V", "Medium", 79],
        ["Python training for freshers", "100–1K", "30–50", "0.40–1.80", "1K–10K", "100–1K", "C", "PAA", "Medium", 81],
        ["Python practical training", "10–100", "25–40", "0.30–1.50", "100–1K", "100–1K", "C", "PAA", "Easy", 83],
        ["Python automation projects", "100–1K", "30–50", "0.20–1.00", "1K–10K", "1K–10K", "I", "FS,V", "Medium", 78],
        ["Python scripting for beginners", "100–1K", "35–55", "0.20–1.20", "1K–10K", "1K–10K", "I", "FS,PAA", "Medium", 74],
      ],
    },
    {
      id: "D", title: "Linux and shell scripting keywords", stage1: 6,
      assessment: "Command-reference searches bring the most traffic, while the course searches carry the buying intent.",
      seoAction: "Combine Linux and shell scripting on one training page, with separate command-reference articles for the informational searches.",
      rows: [
        ["Linux training for beginners", "100–1K", "30–50", "0.30–1.50", "1K–10K", "100–1K", "C", "PAA", "Medium", 80],
        ["Linux course for freshers", "10–100", "20–40", "0.30–1.50", "100–1K", "100–1K", "C", "PAA", "Easy", 84],
        ["Linux shell scripting course", "100–1K", "35–55", "0.30–1.50", "1K–10K", "100–1K", "C", "PAA", "Medium", 74],
        ["Shell scripting for beginners", "100–1K", "40–60", "0.20–1.20", "1K–10K", "1K–10K", "I", "FS,PAA,V", "Hard", 70],
        ["Python and Linux course", "100–1K", "25–45", "0.40–1.80", "1K–10K", "100–1K", "C", "PAA", "Medium", 83],
        ["Linux commands for beginners", "1K–10K", "45–65", "0.10–0.80", "10K–100K", "10K–100K", "I", "FS,PAA,V", "Hard", 66],
        ["Linux administration for freshers", "100–1K", "30–45", "0.40–1.80", "1K–10K", "100–1K", "C", "PAA", "Medium", 79],
        ["bash scripting tutorial", "1K–10K", "40–60", "0.20–1.00", "10K–100K", "10K–100K", "I", "FS,V", "Hard", 62],
        ["Linux admin interview questions", "1K–10K", "35–55", "0.20–1.20", "10K–100K", "1K–10K", "I", "FS,PAA", "Medium", 71],
        ["cron jobs for beginners", "100–1K", "25–45", "0.10–0.70", "1K–10K", "1K–10K", "I", "FS", "Medium", 69],
      ],
    },
    {
      id: "E", title: "REST API and AWS S3 keywords", stage1: 6,
      assessment: "Tutorial-led clusters. They win worldwide informational traffic but rarely convert on their own.",
      seoAction: "Treat REST API and AWS S3 as tutorial content. Publish worked examples with code, and link them to the program page for learners who want guided training.",
      rows: [
        ["REST API for beginners", "1K–10K", "45–65", "0.30–1.50", "10K–100K", "10K–100K", "I", "FS,PAA,V", "Hard", 63],
        ["REST API tutorial", "1K–10K", "50–70", "0.30–1.60", "10K–100K", "10K–100K", "I", "FS,PAA,V", "Hard", 58],
        ["REST API with Python", "1K–10K", "40–60", "0.20–1.20", "10K–100K", "1K–10K", "I", "FS,V", "Hard", 67],
        ["AWS S3 for beginners", "100–1K", "35–55", "0.30–1.50", "1K–10K", "1K–10K", "I", "FS,PAA,V", "Medium", 71],
        ["S3 bucket tutorial", "1K–10K", "35–55", "0.30–1.40", "10K–100K", "10K–100K", "I", "FS,V", "Hard", 66],
        ["AWS S3 course for freshers", "10–100", "20–40", "0.40–1.60", "100–1K", "100–1K", "C", "PAA", "Easy", 82],
        ["what is a REST API", "1K–10K", "50–70", "0.10–0.80", "10K–100K", "10K–100K", "I", "FS,PAA,KP", "Very hard", 55],
        ["Postman API testing for beginners", "100–1K", "30–50", "0.20–1.00", "1K–10K", "1K–10K", "I", "V,PAA", "Medium", 72],
        ["boto3 S3 upload Python", "100–1K", "30–50", "0.20–1.00", "1K–10K", "10K–100K", "I", "FS", "Medium", 73],
        ["AWS CLI commands for beginners", "100–1K", "30–50", "0.20–1.00", "1K–10K", "1K–10K", "I", "FS", "Medium", 70],
      ],
    },
    {
      id: "F", title: "Career roadmaps and projects", stage1: 0,
      assessment: "",
      seoAction: "Publish roadmaps, project ideas and interview preparation for the career stage, and point each one to the IT training page.",
      rows: [
        ["IT projects for freshers", "1K–10K", "35–55", "0.20–1.20", "10K–100K", "1K–10K", "I", "PAA,V,FS", "Medium", 76],
        ["mini projects for IT freshers", "100–1K", "25–45", "0.10–0.80", "1K–10K", "1K–10K", "I", "V,PAA", "Medium", 78],
        ["IT resume for freshers", "1K–10K", "40–60", "0.30–1.50", "10K–100K", "10K–100K", "I", "FS,IP,PAA", "Hard", 64],
        ["fresher IT interview questions", "1K–10K", "45–65", "0.20–1.20", "10K–100K", "10K–100K", "I", "PAA,FS", "Hard", 61],
        ["entry level IT jobs for freshers", "1K–10K", "45–65", "0.30–1.50", "10K–100K", "10K–100K", "C", "PAA", "Hard", 63],
        ["how to get your first IT job", "1K–10K", "40–60", "0.20–1.20", "10K–100K", "10K–100K", "I", "FS,PAA,V", "Hard", 68],
        ["Linux support engineer roadmap", "10–100", "15–35", "0.10–0.80", "100–1K", "100–1K", "I", "PAA", "Easy", 81],
        ["Python automation engineer roadmap", "100–1K", "25–45", "0.20–1.00", "1K–10K", "1K–10K", "I", "FS,PAA", "Medium", 80],
        ["IT jobs for non-IT graduates", "1K–10K", "40–60", "0.30–1.50", "10K–100K", "1K–10K", "C", "PAA", "Hard", 67],
        ["GitHub portfolio for freshers", "10–100", "15–35", "0.10–0.60", "100–1K", "100–1K", "I", "V,PAA", "Easy", 77],
        ["mock interview for IT freshers", "100–1K", "30–50", "0.30–1.40", "1K–10K", "1K–10K", "C", "PAA", "Medium", 73],
        ["IT career roadmap for non-IT graduates", "100–1K", "25–40", "0.10–1.00", "1K–10K", "1K–10K", "I", "FS,PAA", "Medium", 82],
      ],
    },
  ];

  const clusterOf = (c, count) => ({
    id: c.id, title: c.title, assessment: c.assessment, seoAction: c.seoAction,
    keywords: c.rows.slice(0, count).map(kw),
  });

  KE.buildSample = function () {
    const seed = "scale to thrive";
    const r = {
      id: "sample",
      demo: true,
      createdAt: new Date().toISOString(),
      csvInfo: null,
      ctx: {
        seed, geography: "both", websiteType: "Educational website", objective: "Brand visibility",
        about: "", url: "", marketPriority: "equal", dataSource: "estimated",
      },
      s1: {
        positioning: "The research focuses on positioning Scale to Thrive as an educational and career-development brand that attracts students, fresh graduates and aspiring IT professionals.",
        competitors: [
          { category: "Government training institutes", targets: "Python, Linux, Shell Scripting", implication: "Compete through practical, beginner-focused content" },
          { category: "Career-readiness programs", targets: "Industry-ready skills, graduate training", implication: "Build career-focused landing pages" },
          { category: "IT training providers", targets: "Python, AWS, Linux, projects", implication: "Differentiate through combined curriculum" },
        ],
        examples: [
          { name: "NIELIT", detail: "Publishes dedicated Python and Linux Shell Scripting training programs." },
          { name: "PwC", detail: "Positions its Career Readiness Training Programme around industry-relevant skills and career pathways." },
          { name: "AWS re/Start", detail: "Targets people starting IT careers, including learners without prior technology experience." },
        ],
        observation: "Scale to Thrive should not position itself as just another Python course. Its differentiator should be the combined learning journey: foundational IT skills, practical exercises and career preparation.",
        clusters: CLUSTERS.filter((c) => c.stage1 > 0).map((c) => clusterOf(c, c.stage1)),
        shortlist: [
          { keyword: "IT training for freshers", kd: "30–45", volumePotential: "Medium", opportunity: "High" },
          { keyword: "practical IT training for freshers", kd: "20–35", volumePotential: "Low", opportunity: "High" },
          { keyword: "industry ready training for freshers", kd: "20–35", volumePotential: "Low", opportunity: "High" },
          { keyword: "IT course for non-IT graduates", kd: "25–40", volumePotential: "Medium", opportunity: "High" },
          { keyword: "Python course for freshers", kd: "30–50", volumePotential: "Medium", opportunity: "High" },
          { keyword: "Linux course for freshers", kd: "20–40", volumePotential: "Low", opportunity: "High" },
          { keyword: "IT skills for freshers", kd: "40–60", volumePotential: "Medium–High", opportunity: "Medium" },
          { keyword: "Python course for beginners", kd: "45–65", volumePotential: "High", opportunity: "Medium" },
          { keyword: "AWS S3 for beginners", kd: "35–55", volumePotential: "Medium", opportunity: "Medium" },
          { keyword: "REST API tutorial", kd: "50–70", volumePotential: "High", opportunity: "Medium" },
        ],
        shortlistNote: "Start with keywords 1–6. They fit the program closely and carry more achievable competition than broad terms such as Python course.",
        structure: {
          primary: { title: "Scale to Thrive", subtitle: "Practical IT training and career preparation for freshers" },
          clusters: [
            { title: "Python training", scope: "Beginner Python, automation, projects" },
            { title: "Linux training", scope: "Linux basics, commands, administration" },
            { title: "Shell scripting", scope: "Bash, automation, scripting exercises" },
            { title: "REST API", scope: "API fundamentals and practical examples" },
            { title: "AWS S3", scope: "Cloud storage fundamentals" },
            { title: "Career preparation", scope: "IT roles, projects and interview readiness" },
          ],
          note: "Each cluster should have its own landing page and supporting articles, with internal links pointing back to the main Scale to Thrive program page.",
        },
        contentPlan: [
          { title: "Scale to Thrive – IT Training Program for Freshers", keyword: "Scale to Thrive program", intent: "Navigational" },
          { title: "Best IT Skills for Freshers in 2027", keyword: "IT skills for freshers", intent: "Informational" },
          { title: "Python Roadmap for Freshers", keyword: "Python course for freshers", intent: "Informational" },
          { title: "Why Every IT Fresher Should Learn Linux", keyword: "Linux training for beginners", intent: "Informational" },
          { title: "25 Essential Linux Commands for Beginners", keyword: "Linux commands for beginners", intent: "Informational" },
          { title: "Shell Scripting Roadmap for Beginners", keyword: "Shell scripting for beginners", intent: "Informational" },
          { title: "What Is a REST API? Beginner's Guide", keyword: "REST API basics", intent: "Informational" },
          { title: "AWS S3 Explained with Practical Examples", keyword: "AWS S3 for beginners", intent: "Informational" },
          { title: "How to Become a Python Automation Engineer", keyword: "Python automation course", intent: "Informational" },
          { title: "How to Prepare for Your First IT Job", keyword: "IT training for freshers", intent: "Informational" },
        ],
        contentNote: "The technical content should demonstrate practical expertise, not simply repeat definitions. For example, publish actual Python automation exercises, Linux command demonstrations and REST API examples.",
        geo: {
          india: {
            keywords: ["IT training for freshers", "Python course for freshers", "Job-oriented IT courses", "Linux training for beginners", "IT skills after graduation"],
            recommended: "Focus on Indian students, graduates and early-career professionals.",
          },
          worldwide: {
            keywords: ["Python programming for beginners", "Linux fundamentals", "Shell scripting tutorials", "REST API tutorials", "AWS S3 tutorials"],
            recommended: "Publish English technical tutorials that can attract worldwide informational traffic.",
          },
        },
        implementation: [
          { activity: "Brand homepage optimization", priority: "Critical", purpose: "Own branded searches" },
          { activity: "Program landing page", priority: "Critical", purpose: "Explain the complete program" },
          { activity: "Python and Linux landing pages", priority: "High", purpose: "Attract relevant searches" },
          { activity: "Technical tutorial articles", priority: "High", purpose: "Build organic visibility" },
          { activity: "FAQ content", priority: "High", purpose: "Address student questions" },
          { activity: "Internal linking", priority: "High", purpose: "Distribute page authority" },
          { activity: "LinkedIn and YouTube brand presence", priority: "Medium", purpose: "Strengthen brand discovery" },
          { activity: "Backlinks from relevant education websites", priority: "Medium", purpose: "Improve authority" },
        ],
        seoTitle: "Scale to Thrive | Practical IT Training Program for Freshers",
        metaDescription: "Build practical IT skills with Scale to Thrive. Learn Python, Linux, Shell Scripting, REST APIs and AWS fundamentals through structured training and hands-on learning.",
        strategicPoint: "Don't chase high search volume just to increase traffic. Scale to Thrive needs relevant students discovering the brand, not thousands of visitors looking for unrelated Python definitions.",
      },
      s2: {
        serp: {
          rows: [
            { organization: "Infosys Springboard", positioning: "Digital skills and graduate learning", opportunity: "Beginner-friendly practical curriculum" },
            { organization: "PwC", positioning: "Career readiness and industry skills", opportunity: "Structured career preparation" },
            { organization: "NIELIT", positioning: "Formal technical courses", opportunity: "Practical learning and project-based differentiation" },
            { organization: "Dr. Reddy's Foundation", positioning: "Employability and technical skills", opportunity: "Combine technical and workplace readiness" },
          ],
          insight: "India's skill-development strategy increasingly emphasizes employer relevance, employability outcomes and career progression. Scale to Thrive should communicate learning outcomes rather than simply list course topics.",
        },
        clusters: CLUSTERS.map((c) => clusterOf(c, c.rows.length)),
        urlMap: [
          { url: "/", primary: "Scale to Thrive", supporting: "Scale to Thrive program" },
          { url: "/it-training-for-freshers/", primary: "IT training for freshers", supporting: "Industry-ready training" },
          { url: "/python-training/", primary: "Python training for freshers", supporting: "Python practical training" },
          { url: "/linux-training/", primary: "Linux training for beginners", supporting: "Linux course for freshers" },
          { url: "/shell-scripting/", primary: "Shell scripting for beginners", supporting: "Bash scripting" },
          { url: "/rest-api-training/", primary: "REST API for beginners", supporting: "REST API with Python" },
          { url: "/aws-s3-training/", primary: "AWS S3 for beginners", supporting: "S3 bucket tutorial" },
          { url: "/career-roadmap/", primary: "IT career roadmap for freshers", supporting: "Entry-level IT skills" },
          { url: "/projects/", primary: "IT projects for freshers", supporting: "Python automation projects" },
        ],
        effort: {
          india: 50, worldwide: 50,
          indiaFocus: ["Freshers", "Graduates", "Non-IT students", "Entry-level IT careers"],
          worldwideFocus: ["Technical tutorials", "Python projects", "Linux guides", "REST API and AWS"],
          note: "Do not create duplicate India and global pages just to target different countries. Add genuine local context where it benefits readers.",
        },
        roadmap: [
          { period: "Days 1–15", work: "Brand homepage and program page", target: "2 pages" },
          { period: "Days 16–30", work: "Python and Linux landing pages", target: "2 pages" },
          { period: "Days 31–45", work: "Shell scripting and REST API", target: "2 pages" },
          { period: "Days 46–60", work: "AWS S3 and career roadmap", target: "2 pages" },
          { period: "Days 61–75", work: "Technical tutorials and projects", target: "5 articles" },
          { period: "Days 76–90", work: "Internal links, content refresh and authority building", target: "Optimization" },
        ],
        kpis: [
          { kpi: "Branded impressions", tells: "Whether people are discovering Scale to Thrive" },
          { kpi: "Branded clicks", tells: "Whether people are visiting after searching the brand" },
          { kpi: "Non-branded impressions", tells: "Whether educational content is gaining visibility" },
          { kpi: "Organic clicks", tells: "Actual search traffic" },
          { kpi: "Average position", tells: "Search visibility trend" },
          { kpi: "CTR", tells: "How effectively titles attract clicks" },
          { kpi: "Returning visitors", tells: "Whether users return to the brand" },
          { kpi: "Enquiry conversions", tells: "Whether visitors become prospective learners" },
        ],
        recommendation: "Publish the brand page and the IT training for freshers page first, then add one landing page per cluster. Write each tutorial around a project a fresher can finish and put on GitHub. Hold off on broad terms such as Python course for beginners until the landing pages are earning impressions.",
        csvTotal: 0,
      },
    };
    const s3 = KE.stage3.start(r, "lowkd");
    s3.topics = [
      { topic: "Brand identity", primary: "scale to thrive", secondary: ["scale to thrive program", "scale to thrive training", "scale to thrive IT program", "scale to thrive course"], content: "Brand landing page", pages: "One landing page" },
      { topic: "Fresher training", primary: "practical IT training for freshers", secondary: ["industry ready training for freshers", "IT course for non-IT graduates"], content: "Program page", pages: "One core landing page" },
      { topic: "Python + Linux", primary: "Python and Linux course", secondary: ["Python practical training", "Python practical projects for beginners"], content: "Curriculum page", pages: "One landing page" },
      { topic: "Linux and cloud basics", primary: "Linux course for freshers", secondary: ["AWS S3 course for freshers", "cron jobs for beginners"], content: "Linux learning page", pages: "One landing page" },
      { topic: "Career development", primary: "IT career roadmap for freshers", secondary: ["IT career roadmap for non-IT graduates", "Linux support engineer roadmap", "Python automation engineer roadmap"], content: "Career roadmap", pages: "One guide with role sections" },
      { topic: "Practical projects", primary: "mini projects for IT freshers", secondary: ["GitHub portfolio for freshers"], content: "Project tutorials", pages: "One projects hub" },
    ];
    s3.cannibal = {
      risks: [
        { a: "Python and Linux course", b: "Python practical training", risk: "High", action: "Combine into one curriculum page" },
        { a: "IT training for freshers", b: "practical IT training for freshers", risk: "High", action: "Use one primary landing page" },
        { a: "scale to thrive training", b: "scale to thrive course", risk: "High", action: "One branded program page" },
        { a: "Linux course for freshers", b: "Linux training for beginners", risk: "High", action: "Consolidate unless the results pages differ" },
        { a: "Linux course for freshers", b: "cron jobs for beginners", risk: "Medium", action: "Separate only with distinct learning objectives" },
        { a: "IT career roadmap for freshers", b: "Python automation engineer roadmap", risk: "Medium", action: "General career page plus a focused role guide" },
        { a: "mini projects for IT freshers", b: "Python practical projects for beginners", risk: "Low–Medium", action: "Parent projects page plus a dedicated tutorial" },
      ],
      control: [
        "1. One primary keyword per URL. Record it in the keyword map before a page is written.",
        "2. A secondary keyword supports its parent page. It gets its own page only if its search results differ.",
        "3. Before publishing, search the primary keyword and compare the results with the pages already planned.",
        "4. Merge pages that target the same intent and redirect the weaker URL to the stronger one.",
        "5. Give each article one job: answer one question and link up to its parent page.",
        "6. Use descriptive anchor text, and link every supporting page to its primary page.",
        "7. Each month, check Search Console for two URLs that share one query.",
      ].join("\n"),
      note: "These checks are made between proposed pages, not on an existing website, because no website URL was provided.",
    };
    s3.competitors = [
      { id: "c1", name: "NIELIT", website: "https://www.nielit.gov.in", summary: "Offers industrial training covering Python and other technical areas, with course duration, candidate requirements and syllabus information.", opportunity: "Provide a connected learning path for entry-level IT roles rather than isolated technical training subjects.", logo: "" },
      { id: "c2", name: "AMD Academy", website: "", summary: "Its Linux and SysAdmin training page describes practical labs, Linux administration, networking and Shell Scripting.", opportunity: "Differentiate with an integrated Python, Linux, Shell, API and cloud-storage learning journey.", logo: "" },
      { id: "c3", name: "Scaler School of Technology", website: "https://www.scaler.com", summary: "Its Python course pages include curriculum, training hours, projects, mentorship and career support.", opportunity: "Focus on a clearly differentiated entry-level IT foundation program with visible outcomes.", logo: "" },
      { id: "c4", name: "Infosys Springboard", website: "", summary: "Publishes free digital skills courses for students and graduates.", opportunity: "Offer a guided, instructor-led path where self-paced catalogues leave learners to plan alone.", logo: "" },
    ];
    s3.gaps = [
      { topic: "Entry-level IT roadmap", gap: "Competitors list courses but rarely show one connected path from Linux to Python to cloud storage.", action: "Publish a roadmap page that links each module to a project." },
      { topic: "Practical labs", gap: "Syllabus pages describe topics, not the labs students complete.", action: "Publish lab walkthroughs with the steps and the outcome." },
      { topic: "Non-IT graduates", gap: "Few pages speak to graduates switching from non-IT degrees.", action: "Write a pathway guide for non-IT graduates." },
      { topic: "Assessment and outcomes", gap: "Pages rarely show how learning is assessed.", action: "Publish the assessment structure and project criteria." },
      { topic: "Responsible AI use", gap: "Few training pages explain how AI tools are used safely in IT work.", action: "Publish a short guide on reviewing AI-generated code." },
    ];
    s3.recommendations = [
      { title: "Publish the brand and program pages", detail: "They protect branded searches and explain the program in one place. Everything else links back to them.", when: "Days 1–15" },
      { title: "Settle one primary keyword per page", detail: "Use the keyword map and the control checklist before writing, so no two pages compete.", when: "Days 1–15" },
      { title: "Replace estimates with Ahrefs data", detail: "Upload an Ahrefs export for the top 20 and re-score them. The estimates here are directional.", when: "Days 16–30" },
      { title: "Build one landing page per parent topic", detail: "Start with fresher training, then Python and Linux, then career development.", when: "Days 16–45" },
      { title: "Publish the content-gap articles", detail: "The roadmap, lab walkthroughs and the non-IT graduate pathway fill what competitors leave out.", when: "Days 31–75" },
      { title: "Track branded and non-branded queries", detail: "Review Search Console monthly to see whether new pages earn impressions and whether any pages share a query.", when: "From day 30" },
    ];
    return r;
  };
})();
