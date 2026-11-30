# Keyword Explorer — requirements & references

**Status: all three stages and the PDF report are built and published (Additions 8 and 10).**
Append new material under "Additions" below; don't rewrite earlier sections.

## Goal

Build our own keyword explorer, modelled on Ahrefs Keywords Explorer, and deploy it as a
Claude **artifact**. It is used for Scale to Thrive SEO research (educational / career
brand: students, fresh graduates, aspiring IT professionals).

## Results table — columns (match Ahrefs)

| # | Column | Meaning |
|---|--------|---------|
| 1 | Keyword | Target search phrase |
| 2 | Volume | Monthly search volume |
| 3 | KD | Keyword Difficulty, 0–100 |
| 4 | CPC | Cost per click |
| 5 | Global Volume | Worldwide search volume |
| 6 | Traffic Potential | Estimated traffic potential |
| 7 | Search Intent | Informational, Commercial, Transactional or Navigational |
| 8 | SERP Opportunities | Featured snippets, People Also Ask, etc. |
| 9 | Ranking Difficulty | Practical ranking assessment |

## Intake flow — ask the user step by step

Reference: [`references/01-intake-form.png`](references/01-intake-form.png). The tool must
ask the same four questions, numbered, in this order, ending in a single full-width
button.

1. **Enter your seed keyword** — free-text field (screenshot value: `scale to thrive`)
2. **Target geography** — single choice
   - India + Worldwide *(selected in screenshot)*
   - India only
   - Worldwide only
3. **Website type** — single choice
   - Blog / Information website
   - Business website
   - E-commerce website
   - Educational website *(selected in screenshot)*
4. **Primary objective** — single choice
   - Organic traffic
   - Lead generation
   - Conversions
   - Brand visibility *(selected in screenshot)*

Button: **Start Keyword Exploration →**

Visual style in the screenshot: dark theme, rounded pill inputs, radio circles, bold
numbered headings, light pill button.

## Result flow — what comes back

Reference: [`references/02-chatgpt-seo-keyword-exploration-result.webp`](references/02-chatgpt-seo-keyword-exploration-result.webp)
(ChatGPT conversation titled "SEO Keyword Exploration", run on the intake answers above).
Its response is structured like this:

1. **Recap of the answers**, e.g. "Primary objective: Brand visibility".
2. **Positioning statement** derived from the answers — "The research will focus on
   positioning Scale to Thrive as an educational and career-development brand, attracting
   students, fresh graduates and aspiring IT professionals."
3. **Starting context** taken from the program's subject areas: Python, Linux, Shell
   Scripting, REST APIs, AWS S3 and entry-level IT career preparation
   (see [`../program-reference.md`](../program-reference.md)).
4. **"Important metric distinction"** — an honesty note: with no live Ahrefs account
   connected, it does not present invented search volumes or KD scores as real Ahrefs
   data. It separates **verified observations**, **estimated metrics** and **metrics
   requiring an Ahrefs export**.
5. **Numbered sections**, starting with **"1. Initial SERP and competitor analysis"**:
   - a lead-in sentence ("three important competing content categories")
   - a 3-column table: *Competitor category | What they target | SEO implication*
     (government training institutes; career-readiness programs; IT training providers)
   - "Some useful examples from the search" — bullets, each with a source citation chip
     (e.g. NIELIT, PwC, AWS re/Start)

The first screenshot is cut off after section 1. Section 2 and its keyword clusters are
captured under "Additions" below.

## Open questions (to settle before building)

- **Where do the numbers come from?** Ahrefs-grade volume/KD/CPC/traffic potential need a
  real data source (Ahrefs or DataForSEO API, or a CSV export the user pastes in).
  Without one, values are estimates and the UI must label them that way — the second
  reference does exactly this, and we should keep that labelling.
  **Update:** the reference's second form (Addition 5) asks the user to choose between
  uploading an Ahrefs CSV and continuing with estimated metrics, so the tool should offer
  both. A live API key is not in the reference.
- Which columns can be computed from live search results (intent, SERP opportunities,
  ranking difficulty) versus needing an external provider (volume, KD, CPC, global
  volume, traffic potential)?
- How many keywords per run, and should results be sortable, filterable, exportable (CSV)?
- Should earlier runs be saved between visits?

## Additions

### Addition 1 — how the result is structured for the seed keyword

References: [`03`](references/03-chatgpt-metrics-section-clusters-A-B.webp) (section 2,
clusters A and B) and [`04`](references/04-chatgpt-metrics-section-clusters-C-D.webp)
(clusters C and D). Same ChatGPT conversation as reference 02, run on the intake answers
(seed `scale to thrive`, India + Worldwide, Educational website, Brand visibility).

**Section 1 ends with a takeaway** ("My observation: Scale to Thrive should not position
itself as just another Python course. Its differentiator should be the combined learning
journey: foundational IT skills, practical exercises and career preparation.").

**Section 2, "Ahrefs-style keyword metrics"** opens with a disclaimer: *"All figures below
are directional estimates for keyword planning, not verified Ahrefs or Google Keyword
Planner data. Monthly volume bands are India / worldwide respectively. Worldwide includes
India."*

The keywords are **grouped into lettered clusters**, one table per cluster, each cluster
holding 6 keywords. The grouping is derived from the seed keyword plus the program's
subject areas:

| Cluster | Title | Notes |
|---------|-------|-------|
| A | Branded keywords | Followed by an **"Assessment:"** paragraph |
| B | IT training and career-development keywords | Rows visible only in part |
| C | Python keyword cluster | |
| D | Linux and Shell Scripting cluster | |
| E | REST API and AWS S3 cluster | Heading visible, rows not captured |

Each cluster table has five columns: **Keyword | India volume | Global volume | KD est. |
Intent**. Note the differences from the nine-column Ahrefs table at the top of this
document: this reference has *no* CPC, Traffic Potential, SERP Opportunities or Ranking
Difficulty columns, and it splits volume into India and Global because the geography
answer was "India + Worldwide" (inferred, not stated in the screenshots).

Values are **ranges, not point numbers**:
- **Volume bands** (order of magnitude): `0–10`, `10–100`, `100–1K`, `1K–10K`, `10K–100K`
- **KD est.** as a 20-point range: `25–45`, `30–50`, `35–55`, `40–60`, `45–65`, `20–40`;
  brand terms get `0–5`
- **Intent** values seen: Navigational, Commercial, Informational (no Transactional yet)

**Assessment paragraph (cluster A)**: "These are brand-protection keywords, not your primary
traffic generators. Their search volume could be zero until the brand develops
recognition." So each cluster can carry a short written judgement under its table.

#### Transcribed rows

**A. Branded keywords** — every row has India `0–10`, Global `0–10`, KD `0–5`

| Keyword | Intent |
|---------|--------|
| scale to thrive | Navigational |
| scale to thrive program | Navigational |
| scale to thrive training | Commercial |
| scale to thrive course | Commercial |
| scale to thrive for freshers | Commercial |
| scale to thrive IT program | Commercial |

**B. IT training and career-development keywords** (only three rows are visible)

| Keyword | India volume | Global volume | KD est. | Intent |
|---------|--------------|---------------|---------|--------|
| IT training for freshers | …1K (cut off) | 1K–10K | 25–45 | Commercial |
| IT skills for freshers | 1K–10K | 1K–10K | 30–50 | Informational |
| IT course for non-IT graduates | 100–1K | 1K–10K | 25–45 | Commercial |

**C. Python keyword cluster**

| Keyword | India volume | Global volume | KD est. | Intent |
|---------|--------------|---------------|---------|--------|
| Python course for beginners | 1K–10K | 10K–100K | 45–65 | Commercial |
| Python course for freshers | 100–1K | 1K–10K | 30–50 | Commercial |
| Python training for beginners | 1K–10K | 10K–100K | 45–65 | Commercial |
| Python programming for freshers | 100–1K | 1K–10K | 30–50 | Informational |
| Python automation course | 100–1K | 1K–10K | 35–55 | Commercial |
| Python practical projects for beginners | 100–1K | 1K–10K | 25–45 | Informational |

**D. Linux and Shell Scripting cluster**

| Keyword | India volume | Global volume | KD est. | Intent |
|---------|--------------|---------------|---------|--------|
| Linux training for beginners | 100–1K | 1K–10K | 30–50 | Commercial |
| Linux course for freshers | 10–100 | 100–1K | 20–40 | Commercial |
| Linux shell scripting course | 100–1K | 1K–10K | 35–55 | Commercial |
| Shell scripting for beginners | 100–1K | 1K–10K | 40–60 | Informational |
| Python and Linux course | 100–1K | 1K–10K | 25–45 | Commercial |
| Linux commands for beginners | 1K–10K (partly hidden) | 10K–100K | 45–65 | Informational |

These figures are ChatGPT's own estimates, kept here only to show the shape of the
output. They are not data to reuse.

#### What this implies for the build (interpretation, to confirm)

- Output is a set of **themed keyword clusters**, each a table plus a one-line assessment,
  not one flat list.
- The cluster themes come from the seed keyword and the site's subject matter, so the
  tool needs the program context (`../program-reference.md`) or has to ask for it.
- The honesty disclaimer and the "estimate vs. verified" labelling appear above the
  tables and should be kept.
- The target table is the nine Ahrefs columns, so each cluster table would carry all
  nine, with this reference supplying the grouping, banding and wording rather than the
  column list. Confirm this reading.

### Addition 2 — the later sections: prioritised targets, site structure, content plan

References: [`05`](references/05-chatgpt-section-4-keyword-opportunity-analysis.webp)
(section 4) and [`06`](references/06-chatgpt-sections-5-6-cluster-structure.webp) (end of
section 4, section 5, start of section 6). Same ChatGPT conversation.

**Result outline as known so far**

| # | Section | Captured |
|---|---------|----------|
| 1 | Initial SERP and competitor analysis | "Result flow" section / reference 02 |
| 2 | Ahrefs-style keyword metrics (clusters A–E) | Addition 1 / references 03, 04 |
| 3 | *(not captured — no screenshot yet)* | no |
| 4 | Keyword opportunity analysis | below |
| 5 | Keyword cluster structure | below |
| 6 | Recommended content and ranking opportunities | Addition 3 / reference 07 |
| 7 | India vs Worldwide strategy | Addition 3 / reference 08 |
| 8 | SEO implementation priorities | Addition 4 / reference 09 |
| 9 | Actual metrics vs estimated metrics | Addition 4 / reference 10 |
| 10 | Next stage – Filtered keyword exploration, with a second form | Addition 4 / reference 10, Addition 5 / reference 11 |

Section 10 is the last section: reference 11 ends with the message's action icons (copy,
like, share).

#### 4. Keyword opportunity analysis

Lead-in: "These are my recommended initial targets." A single prioritised table of 10
keywords, pulled from the cluster tables above. Columns: **Priority | Keyword | KD estimate
| Volume potential | Opportunity**. Opportunity is a coloured badge: green **High**,
orange **Medium**. Volume potential here is a word (Low, Low–Medium, Medium, Medium–High,
High), not a volume band.

| Priority | Keyword | KD estimate | Volume potential | Opportunity |
|----------|---------|-------------|------------------|-------------|
| 1 | IT training for freshers | 25–45 | Medium | High |
| 2 | Python course for freshers | 30–50 | Medium | High |
| 3 | Python and Linux course | 25–45 | Low–Medium | High |
| 4 | Industry ready training for freshers | 25–45 | Medium | High |
| 5 | Linux course for freshers | 20–40 | Low | High |
| 6 | Practical IT training for freshers | 15–35 | Low | High |
| 7 | IT skills for freshers | 30–50 | Medium–High | Medium |
| 8 | Python course for beginners | 45–65 | High | Medium |
| 9 | AWS S3 for beginners | 35–55 | Medium | Medium |
| 10 | REST API tutorial | 50–70 | High | Medium |

Under the table:
- Italic caveat: *"Opportunity ratings are my strategic assessments, not Ahrefs scores."*
- Recommendation: *"My recommendation is to start with keywords 1–6. They have better
  topical alignment with the program and potentially more achievable competition than broad
  terms such as Python course."*

The pattern: the shortlist favours lower KD and closer fit to the program over raw
volume. The highest-volume terms (Python course for beginners, REST API tutorial) land at
Medium opportunity.

#### 5. Keyword cluster structure

Lead-in: "This is how I would organize the website." Drawn as a bordered card:

- **Top tile**, with a green "Primary brand page" badge: **Scale to Thrive** — "Practical
  IT training and career preparation for freshers".
- **Six cluster tiles** in two columns beneath it, each a title and a one-line scope:

| Cluster | Scope line |
|---------|------------|
| Python training | Beginner Python, automation, projects |
| Linux training | Linux basics, commands, administration |
| Shell scripting | Bash, automation, scripting exercises |
| REST API | API fundamentals and practical examples |
| AWS S3 | Cloud storage fundamentals |
| Career preparation | IT roles, projects and interview readiness |

Closing line: *"Each cluster should have its own landing page and supporting articles, with
internal links pointing back to the main Scale to Thrive program page."*

#### 6. Recommended content and ranking opportunities

Header only in reference 06; the full table is in Addition 3 below.

#### What this implies for the build (interpretation, to confirm)

- Beyond the keyword table, the result includes a **ranked shortlist** with a High /
  Medium opportunity badge, a recommendation on where to start, and a stated reason.
- It also includes a **site structure**: one primary brand page plus topic clusters, each
  with its own landing page and supporting articles.
- It ends with a **content plan**: a content title mapped to a target keyword and its
  search intent.
- "Opportunity" is the closest thing here to the *Ranking Difficulty* and *SERP
  Opportunities* columns in the nine-column table. Whether it is the same thing or an
  extra column is not yet decided.
- Every strategic rating is labelled as the assistant's judgement, not Ahrefs data. Keep
  that wording pattern.

### Addition 3 — content plan and India vs Worldwide strategy

References: [`07`](references/07-chatgpt-section-6-content-plan.webp) (section 6, start of
section 7) and [`08`](references/08-chatgpt-section-7-india-vs-worldwide.webp) (section 7).
Same ChatGPT conversation.

#### 6. Recommended content and ranking opportunities

Columns: **Content title | Target keyword | Search intent**. Ten rows, one article or page
per row, each mapped to a keyword from the earlier sections.

| Content title | Target keyword | Search intent |
|---------------|----------------|---------------|
| Scale to Thrive – IT Training Program for Freshers | Scale to Thrive program | Navigational |
| Best IT Skills for Freshers in 2027 | IT skills for freshers | Informational |
| Python Roadmap for Freshers | Python course for freshers | Informational |
| Why Every IT Fresher Should Learn Linux | Linux training for beginners | Informational |
| 25 Essential Linux Commands for Beginners | Linux commands for beginners | Informational |
| Shell Scripting Roadmap for Beginners | Shell scripting for beginners | Informational |
| What Is a REST API? Beginner's Guide | REST API basics | Informational |
| AWS S3 Explained with Practical Examples | AWS S3 for beginners | Informational |
| How to Become a Python Automation Engineer | Python automation course | Informational |
| How to Prepare for Your First IT Job | IT training for freshers | Informational |

Closing line: *"The technical content should demonstrate practical expertise, not simply
repeat definitions. For example, publish actual Python automation exercises, Linux command
demonstrations and REST API examples."*

Observations from comparing sections:
- Search intent here describes the **content piece**, not the keyword. Several target
  keywords were tagged *Commercial* in section 2 (Python course for freshers, Linux training
  for beginners, Python automation course, IT training for freshers) but their articles are
  tagged *Informational*. The build should decide whether to show keyword intent, content
  intent, or both.
- "REST API basics" appears as a target keyword here but is not in the cluster tables that
  were captured.

#### 7. India vs Worldwide strategy

Two stacked blocks inside one bordered card, each with a coloured priority badge, five
keywords, and a "Recommended:" line.

**India targeting** — green badge **Primary priority**
- IT training for freshers
- Python course for freshers
- Job-oriented IT courses
- Linux training for beginners
- IT skills after graduation

*Recommended:* "Focus on Indian students, graduates and early-career professionals."

**Worldwide targeting** — blue badge **Secondary priority**
- Python programming for beginners
- Linux fundamentals
- Shell scripting tutorials
- REST API tutorials
- AWS S3 tutorials

*Recommended:* "Publish English technical tutorials that can attract worldwide
informational traffic." (A scroll arrow covers part of this line in the screenshot; the
words "s th" in "tutorials that" are reconstructed.)

The split follows a clear logic: India targets course-seeking, job-focused phrases
("for freshers", "job-oriented", "after graduation"); Worldwide targets generic
tutorial-style informational phrases.

#### What this adds for the build (interpretation, to confirm)

- The result is a **seven-section report**, not just a table: competitor analysis,
  metrics by cluster, (section 3 unknown), ranked shortlist, site structure, content plan,
  and geography strategy.
- The **geography answer from the intake form drives section 7**. With "India +
  Worldwide" selected, the tool produces separate India and Worldwide plans. "India only" or
  "Worldwide only" would presumably collapse this to one block and change the volume
  columns. Confirm.
- The **website type** and **primary objective** answers presumably shape the framing
  (this run: educational site, brand visibility). Nothing in the screenshots shows exactly
  how, so that is still open.
- Section 7's reasons are written as one-line recommendations, matching the "assessment"
  and "recommendation" style in sections 2 and 4.

### Addition 4 — implementation priorities, metric status, and the next stage

Owner feedback after Addition 3: *"you are understanding the process right."* That is a
general confirmation of the overall process. It does not answer the specific "to confirm"
questions above (nine columns per cluster, keyword vs content intent, data source), so
those stay open.

References: [`09`](references/09-chatgpt-section-8-implementation-priorities.webp)
(section 8) and [`10`](references/10-chatgpt-sections-9-10-metric-status-and-next-stage.webp)
(sections 9 and 10). Same ChatGPT conversation.

#### 8. SEO implementation priorities

Columns: **Activity | Priority | Purpose**. Eight rows, ordered Critical, then High, then
Medium.

| Activity | Priority | Purpose |
|----------|----------|---------|
| Brand homepage optimization | Critical | Own branded searches |
| Program landing page | Critical | Explain the complete program |
| Python and Linux landing pages | High | Attract relevant searches |
| Technical tutorial articles | High | Build organic visibility |
| FAQ content | High | Address student questions |
| Internal linking | High | Distribute page authority |
| LinkedIn and YouTube brand presence | Medium | Strengthen brand discovery |
| Backlinks from relevant education websites | Medium | Improve authority |

Followed by two ready-to-use snippets, shown in code formatting:

- **Suggested homepage SEO title:**
  `Scale to Thrive | Practical IT Training Program for Freshers`
- **Suggested meta description:**
  `Build practical IT skills with Scale to Thrive. Learn Python, Linux, Shell Scripting,
  REST APIs and AWS fundamentals through structured training and hands-on learning.`

A thin rule closes the section.

#### 9. Actual metrics vs estimated metrics

A transparency table: **Metric | Current research status**. This is the same honesty note
from the top of the result (reference 02), now stated per metric.

| Metric | Current research status |
|--------|-------------------------|
| Search volume – India | Estimated |
| Search volume – Worldwide | Estimated |
| Keyword Difficulty | Estimated |
| CPC | Estimated |
| Global volume | Estimated |
| Traffic Potential | Not verified |
| Search intent | Research-based classification |
| Competitor content | Verified through public search |
| Actual Ahrefs ranking data | Not available |

Closing line: *"For actual Ahrefs metrics, we need an Ahrefs CSV export containing Search
Volume, KD, CPC, Global Volume and SERP information."*

So the reference process names its own route to real numbers: the user supplies an Ahrefs
CSV export with those five fields.

#### 10. Next stage – Filtered keyword exploration

*"I recommend proceeding to a more detailed keyword database with 50–100 keywords,
keyword grouping, opportunity scoring and a final priority list."* It then begins a
follow-up question: *"Before that, I need one important detail:"* The screenshot ends
there, so **the detail it asks for is not captured yet**.

#### What this adds for the build (interpretation, to confirm)

- The process has **two stages**. Stage 1 is the overview report (sections 1–9). Stage 2
  is a filtered exploration: 50–100 keywords, grouping, opportunity scoring and a final
  priority list. Stage 2 is gated by a **follow-up question** to the user, which we have
  not seen yet. The intake form (four questions) is therefore not the only question the
  tool asks.
- The **per-metric status labels** map onto the nine target columns: Volume, KD, CPC and
  Global Volume are *Estimated*; Traffic Potential is *Not verified*; Search Intent is
  *Research-based classification*. A natural design is a small status tag on each column
  header, switching to *Verified* when real data is supplied.
- The **Ahrefs CSV export** is the reference's own way to get real metrics. That makes
  CSV import a candidate answer to the open data-source question, alongside live API keys.
  The decision is still the owner's.
- Section 8 adds a **prioritised action list** and **ready-made SEO title and meta
  description**, so the output covers on-page copy, not only keyword data.

### Addition 5 — the second question form (stage 2 intake)

Owner feedback: *"you are understanding how its asking right."*

Reference: [`11`](references/11-chatgpt-section-10-follow-up-form.webp). This is the
"one important detail" that section 10 promised. It appears as a **bordered form card
inside the result**, below the line "Before that, I need one important detail:".

| Field | Type | Options |
|-------|------|---------|
| **Website URL** | Free-text, rounded input | Placeholder: "Enter Scale to Thrive website URL (if available)". Optional. |
| **Target market priority** | Single choice | India first, worldwide second · **Equal priority India and worldwide** *(selected in screenshot)* · Worldwide first, India second |
| **Keyword data source** | Single choice | I will upload Ahrefs CSV · **Continue with estimated metrics** *(selected in screenshot)* |

Button, full width: **Continue to Keyword Filtering →**

Compared with the first form (reference 01): same question-then-radio-buttons pattern and
the same single full-width button, but the headings here are **not numbered** and the
card sits inside the conversation rather than being the whole screen.

After the form comes a closing note, in bold-lead style:

> **One strategic point:** Don't chase high search volume just to increase traffic. Scale
> to Thrive needs relevant students discovering the brand, not thousands of visitors looking
> for unrelated Python definitions.

That is the end of the response.

#### The complete flow, as now understood (interpretation)

1. **Form 1 (four questions):** seed keyword, target geography, website type, primary
   objective → **Start Keyword Exploration →**
2. **Stage 1 report (sections 1–10):** competitor analysis; keyword metrics by cluster;
   ranked opportunity shortlist; site structure; content plan; India vs Worldwide
   strategy; implementation priorities with title and meta description; actual vs
   estimated metric status; and the recommendation to go deeper.
3. **Form 2 (three fields):** website URL, target market priority, keyword data source
   → **Continue to Keyword Filtering →**
4. **Stage 2, filtered keyword exploration:** 50–100 keywords, grouped, with opportunity
   scoring and a final priority list. *Captured in Addition 6 (references 12–16).*

#### What this settles and what it leaves open

- **Data source: the reference offers a choice.** Upload an Ahrefs CSV (real metrics) or
  continue with estimates (labelled as estimates). The build should do both. This answers
  the earlier open question as far as the reference goes.
- **Target market priority overlaps form 1's geography question.** Form 1 picks which
  markets (India + Worldwide / India only / Worldwide only); form 2 picks their order or
  weight. Whether form 2 should still appear when form 1 picked a single market is not
  shown. A reasonable assumption is to skip that field in that case.
- **Stage 2 output:** now shown in part; see Addition 6.
- **How the estimates and live competitor research are produced inside an artifact** is a
  technical question for the build, not something the screenshots answer.

### Addition 6 — stage 2 output: the keyword database

References: [`12`](references/12-chatgpt-stage2-database-header-and-config.webp),
[`13`](references/13-chatgpt-stage2-serp-validation.webp),
[`14`](references/14-chatgpt-stage2-metric-legend-priority-classes.webp),
[`15`](references/15-chatgpt-stage2-cluster-a-brand.webp) and
[`16`](references/16-chatgpt-stage2-cluster-b-it-training.webp). This is the result
produced after form 2 (reference 11). These screenshots stop at the start of cluster C,
so the **cluster C table and clusters D onward are not captured**. The later sections of
the stage 2 report (sections 4 to 8) are in Addition 7.

#### Page layout, top to bottom

1. A small "Worked for 1m 38s ›" line (collapsed progress indicator).
2. **Title:** "Scale to Thrive – SEO Keyword Database (Stage 2)", with three badge pills:
   green **60 target keywords**, blue **India + Worldwide**, grey **Estimated metrics**.
3. **Research configuration** — a Setting | Selection table that echoes every answer:

   | Setting | Selection |
   |---------|-----------|
   | Seed keyword | Scale to Thrive |
   | Website URL | Not provided |
   | Website category | Educational website |
   | Market | India + Worldwide |
   | Market priority | Equal |
   | Primary objective | Brand visibility |
   | Keyword difficulty | All levels |
   | Search volume | All levels |
   | Data source | Research-based estimates |

   The first six rows come from forms 1 and 2. **"Keyword difficulty: All levels" and
   "Search volume: All levels" were not asked in either form we have seen** (see open
   questions below).
4. **How to read this database** — bullets defining the columns: *India SV* (estimated
   monthly searches in India); *Global SV* (estimated worldwide monthly searches,
   including India); *KD* (estimated difficulty on an Ahrefs-style 0–100 scale); *CPC*
   (indicative estimated USD cost per click). More bullets may follow, cut off. A
   disclaimer paragraph follows, of which only the end is legible: "…measurements. Actual
   search volume may be zero for some long-tail and branded queries."
5. **"1. Market and SERP validation"** — "The public search results provide useful
   evidence about the competitive landscape:" with a linked-organisation table:

   | Organization | Observed positioning | Opportunity for Scale to Thrive |
   |--------------|----------------------|----------------------------------|
   | Infosys Springboard | Digital skills and graduate learning | Beginner-friendly practical curriculum |
   | PwC | Career readiness and industry skills | Structured career preparation |
   | NIELIT | Formal technical courses | Practical learning and project-based differentiation |
   | Dr. Reddy's Foundation | Employability and technical skills | Combine technical and workplace readiness |

   Then: "These are verified examples of competing content and positioning, not proof of
   their rankings for every keyword." (source chip), and "An important market insight:
   India's skill-development strategy increasingly emphasizes employer relevance,
   employability outcomes and career progression. Scale to Thrive should communicate
   learning outcomes rather than simply list course topics." (source chip, NITI Aayog).
6. **"2. Filtered keyword database – 60 keywords"**, which holds:
   - **Metric legend** (Metric | Interpretation): India SV — estimated searches/month in
     India · Global SV — estimated worldwide searches/month, including India · KD —
     estimated difficulty, 0–100 · CPC — estimated advertising cost, USD · **Score —
     strategic opportunity, 0–100**
   - **Priority classification**, four coloured pills:
     **P1** (green) Score 85–100: Target first · **P2** (blue) 75–84: Strong targets ·
     **P3** (orange) 65–74: Secondary targets · **P4** (grey) below 65: Longer-term targets
   - **Cluster tables**, each with a heading, count badge, table and an **SEO action**
     paragraph.

#### Cluster table columns

**Keyword | India SV | Global SV | KD | CPC $ | Intent | Score** — numeric columns
right-aligned. Intent is abbreviated **Nav / Comm / Info**. CPC is a USD range. Volume
bands and KD ranges as in Addition 1. Rows are ordered by theme, not by score.

#### Cluster A – Brand keywords

Badges: green "8 keywords", green "Brand ownership priority".

| Keyword | India SV | Global SV | KD | CPC $ | Intent | Score |
|---------|----------|-----------|----|-------|--------|-------|
| scale to thrive | 0–10 | 0–10 | 0–5 | 0.05–0.30 | Nav | 95 |
| scale to thrive program | 0–10 | 0–10 | 0–5 | 0.05–0.30 | Nav | 94 |
| scale to thrive training | 0–10 | 0–10 | 0–5 | 0.10–0.50 | Comm | 93 |
| scale to thrive course | 0–10 | 0–10 | 0–5 | 0.10–0.50 | Comm | 91 |
| scale to thrive IT program | 0–10 | 0–10 | 0–5 | 0.10–0.50 | Comm | 92 |
| scale to thrive for freshers | 0–10 | 0–10 | 0–5 | 0.10–0.50 | Comm | 90 |
| scale to thrive curriculum | 0–10 | 0–10 | 0–5 | 0.05–0.30 | Info | 86 |
| scale to thrive reviews | 0–10 | 0–10 | 0–10 | 0.05–0.50 | Info | 84 |

**SEO action:** "Build one authoritative brand landing page that answers what the program
is, who it is for, what students learn, how it works and what career pathways it
supports. Do not create eight thin pages for these variations. They belong on one strong
branded page."

#### Cluster B – IT training and fresher career keywords

Badge: green "10 keywords".

| Keyword | India SV | Global SV | KD | CPC $ | Intent | Score |
|---------|----------|-----------|----|-------|--------|-------|
| IT training for freshers | 100–1K | 1K–10K | 30–45 | 0.30–2.00 | Comm | 82 |
| job oriented courses for freshers | 1K–10K | 1K–10K | 40–60 | 0.50–2.50 | Comm | 72 |
| IT skills for freshers | 1K–10K | 10K–100K | 40–60 | 0.20–1.50 | Info | 78 |
| industry ready training for freshers | 10–100 | 100–1K | 20–35 | 0.30–1.50 | Comm | 86 |
| practical IT training for freshers | 10–100 | 100–1K | 20–35 | 0.30–1.50 | Comm | 88 |
| technical training for graduates | 100–1K | 1K–10K | 30–45 | 0.30–1.50 | Comm | 79 |
| IT career roadmap for freshers | 100–1K | 1K–10K | 25–40 | 0.10–1.00 | Info | 85 |
| IT courses after graduation | 1K–10K | 1K–10K | 40–60 | 0.50–2.50 | Comm | 72 |
| IT course for non-IT graduates | 100–1K | 1K–10K | 25–40 | 0.30–1.50 | Comm | 87 |
| employability skills for graduates | 100–1K | 1K–10K | 35–50 | 0.20–1.50 | Info | 77 |

**SEO action:** "Create a dedicated landing page around IT training for freshers.
Supporting articles should cover career roadmaps, non-IT graduate pathways and industry
readiness."

#### Cluster C – Python training keywords

Heading and a green "10 keywords" badge only. Table not captured. Clusters A, B and C
total 28 of the 60 keywords; the other 32 are in clusters not captured.

#### Observations from the data

- **Estimates move between stages.** The same keyword gets different numbers in stage 1
  and stage 2. "IT skills for freshers": Global `1K–10K`, KD `30–50` in stage 1; Global
  `10K–100K`, KD `40–60` in stage 2. "industry ready training for freshers": KD `25–45`
  in section 4 of stage 1; `20–35` here. "practical IT training for freshers": `15–35`
  then `20–35`. "IT course for non-IT graduates": KD `25–45` then `25–40`. The brand
  cluster also grew from 6 keywords to 8 (added *curriculum* and *reviews*).
- **Score is not driven by volume.** Brand terms with volume `0–10` score 84–95, while
  "IT skills for freshers" (the highest-volume keyword in cluster B) scores 78. The score
  seems to favour fit with the objective (here, brand visibility) and low KD. That is an
  inference from the numbers; the screenshots do not state the formula.
- **Priority classes can be derived from Score** using the bands above; no P-label
  column appears in the cluster tables shown.
- **Every cluster ends with a concrete page-level action**, not just data.

#### What this means for the build (interpretation, to confirm)

- **Table columns.** Stage 2's table has seven columns: Keyword, India SV, Global SV,
  KD, CPC, Intent, Score. It has no Traffic Potential, SERP Opportunities or Ranking
  Difficulty. The owner's nine columns are therefore a superset. Proposed: the nine
  requested columns, plus **Score** and the derived **P1–P4** priority, since Score
  drives the whole stage 2 report. Please confirm.
- **Report structure for stage 2:** badges and configuration echo → how to read → market
  and SERP validation → metric legend and priority classes → clusters (heading, badges,
  table, SEO action).
- **Keep estimates stable.** Because estimates changed between stages, the build should
  generate the database once per run and reuse it, so a keyword never shows two different
  values in one session.
- **Keep the labelling.** The "Estimated metrics" badge, the "Estimated" wording in the
  legend and the "verified examples, not proof of rankings" caveat all carry over.

#### New open questions

- **Where do "Keyword difficulty: All levels" and "Search volume: All levels" come from?**
  The button on form 2 is "Continue to *Keyword Filtering*", which hints at a filtering
  step (KD and volume filters) that we have not seen, or these may just be defaults. If a
  filter step exists, please send its screenshot.
- **Remaining clusters.** Which clusters make up the other 32 keywords? Addition 7 shows
  the report has 6 clusters in total, so three more (D–F) are missing. Please send the
  next scroll positions. (What follows the clusters is answered in Addition 7.)

### Addition 7 — how stage 2 finishes: mapping, strategy, roadmap, KPIs, final assessment

References: [`17`](references/17-chatgpt-stage2-section-4-url-mapping.webp),
[`18`](references/18-chatgpt-stage2-sections-5-6-targeting-and-roadmap.webp),
[`19`](references/19-chatgpt-stage2-sections-6-7-roadmap-and-kpis.webp),
[`20`](references/20-chatgpt-stage2-sections-7-8-kpis-and-assessment-start.webp) and
[`21`](references/21-chatgpt-stage2-section-8-final-research-assessment.webp). Same
conversation, continuing directly after the cluster tables of Addition 6. Owner's note:
"see how its finalizing final results."

#### Stage 2 section outline (as known)

| # | Section | Captured |
|---|---------|----------|
| 1 | Market and SERP validation | Addition 6 |
| 2 | Filtered keyword database – 60 keywords (6 clusters) | A, B in Addition 6; C–F missing |
| 3 | *Title not captured.* Contains a numbered list of three categories, the third being "Career-related searches" | last item only |
| 4 | Recommended website keyword mapping | below |
| 5 | India and worldwide targeting strategy | below |
| 6 | Suggested 90-day content roadmap | below |
| 7 | What should be measured? | below |
| 8 | Final research assessment, ending with "My recommendation" | below, recommendation text missing |

#### 3. (title missing) — only the tail is visible

Reference 17 opens with the last list item: "**3. Career-related searches:** Reach
learners who are actively exploring their first IT career." Then: "The third category can
attract relevant users even before they know the Scale to Thrive brand." The first two
items and the section title are not captured. The final assessment's "15 initial priority
targets" probably comes from this section, but that is a guess.

#### 4. Recommended website keyword mapping

Lead-in: "Avoid publishing multiple pages targeting the same keyword. Use one primary page
per search intent." Table: **Proposed URL | Primary keyword | Supporting keywords**, with
URLs in code formatting.

| Proposed URL | Primary keyword | Supporting keywords |
|--------------|-----------------|---------------------|
| `/` | Scale to Thrive | Scale to Thrive program |
| `/it-training-for-freshers/` | IT training for freshers | Industry-ready training |
| `/python-training/` | Python training for freshers | Python practical training |
| `/linux-training/` | Linux training for beginners | Linux course for freshers |
| `/shell-scripting/` | Shell scripting for beginners | Bash scripting |
| `/rest-api-training/` | REST API for beginners | REST API with Python |
| `/aws-s3-training/` | AWS S3 for beginners | S3 bucket tutorial |
| `/career-roadmap/` | IT career roadmap for freshers | Entry-level IT skills |
| `/projects/` | IT projects for freshers | Python automation projects |

Caveat line: "These are proposed URL structures, not existing website pages." (The website
URL was "Not provided" in form 2, so nothing could be checked against a real site.)

#### 5. India and worldwide targeting strategy

Lead-in: "Since you selected equal priority, I recommend a single strong English-language
content strategy initially." Two side-by-side cards:

| India SEO (green) | Worldwide SEO (blue) |
|-------------------|----------------------|
| **50%** — Strategic effort allocation | **50%** — Strategic effort allocation |
| Freshers · Graduates · Non-IT students · Entry-level IT careers | Technical tutorials · Python projects · Linux guides · REST API and AWS |

Then two notes: "These percentages represent the proposed content effort, not expected
traffic distribution." and "Do not create duplicate India and global pages just to target
different countries. Add genuine local context where it benefits readers."

The 50/50 split follows from form 2's **Equal priority** answer. How "India first" or
"Worldwide first" would change the split is not shown.

#### 6. Suggested 90-day content roadmap

Columns: **Period | Work | Target**.

| Period | Work | Target |
|--------|------|--------|
| Days 1–15 | Brand homepage and program page | 2 pages |
| Days 16–30 | Python and Linux landing pages | 2 pages |
| Days 31–45 | Shell scripting and REST API | 2 pages |
| Days 46–60 | AWS S3 and career roadmap | 2 pages |
| Days 61–75 | Technical tutorials and projects | 5 articles |
| Days 76–90 | Internal links, content refresh and authority building | Optimization |

Small-print line: "This is a production plan, not a promise of rankings within 90 days."

#### 7. What should be measured?

"Once the website is live, track these indicators in Google Search Console and GA4."
Columns: **KPI | What it tells you**.

| KPI | What it tells you |
|-----|-------------------|
| Branded impressions | Whether people are discovering Scale to Thrive |
| Branded clicks | Whether people are visiting after searching the brand |
| Non-branded impressions | Whether educational content is gaining visibility |
| Organic clicks | Actual search traffic |
| Average position | Search visibility trend |
| CTR | How effectively titles attract clicks |
| Returning visitors | Whether users return to the brand |
| Enquiry conversions | Whether visitors become prospective learners |

A horizontal rule closes the section.

#### 8. Final research assessment

A bordered summary card titled **"Scale to Thrive SEO opportunity"**, with four stat
tiles, then a status table.

| Stat | Value | Colour |
|------|-------|--------|
| Keywords researched | 60 | green |
| Keyword clusters | 6 | green |
| Initial priority targets | 15 | white |
| Days in initial plan | 90 | white |

**Metric verification status** — Metric | Status, with a coloured pill per status:

| Metric | Status | Pill colour |
|--------|--------|-------------|
| Search volumes | Estimated | orange |
| KD | Estimated | orange |
| CPC | Estimated | orange |
| Keyword intent | Analyst classified | blue |
| Competitor positioning | Publicly verified | green |
| Actual ranking positions | Not available | grey |

Below the card is a heading **"My recommendation"**; its text is cut off at the bottom of
reference 21, so **the recommendation itself, and anything after it, is not captured**.

#### Observations

- **The result is a dashboard-style close.** The report ends with headline numbers and an
  honesty table, not with more tables of keywords.
- **Four status labels with fixed colours** are now clear: *Estimated* (orange),
  *Analyst classified* (blue), *Publicly verified* (green), *Not available* (grey). This
  is a firmer version of the section 9 table in stage 1, with slightly different wording
  ("Analyst classified" for "Research-based classification", "Publicly verified" for
  "Verified through public search").
- **The "this is not X" caveat repeats on every plan-like element:** "not existing website
  pages", "not expected traffic distribution", "not a promise of rankings within 90
  days", "not proof of their rankings for every keyword". That voice should carry over.
- **The 15 priority targets, the 90 days and the 6 clusters tie the summary to earlier
  sections.** The summary numbers should be computed from the report, not typed in.
- **Form answers show up downstream.** Market priority (Equal) sets the 50/50 split; the
  missing website URL is why the URLs are labelled proposed; the objective (Brand
  visibility) shapes the brand-first roadmap.

#### What this means for the build (interpretation, to confirm)

- **Scope.** The full reference is a long report: stage 1 (10 sections) and stage 2 (8
  sections, 60 keywords in 6 clusters), plus two forms. The owner's nine-column table is
  one part of it. Please confirm whether the build should reproduce the whole report or
  centre on the keyword table, clusters and priority list, with the rest as a lighter
  summary.
- **A generated report needs one consistent dataset.** The summary counts, the URL mapping
  and the roadmap all depend on the same keyword set, so the build should create it once
  and derive every section from it (see the stability note in Addition 6).
- **Still missing from the references:** cluster C table; clusters D–F; stage 2 section 3
  (title and first two items); the text of "My recommendation"; anything after it.

### Addition 8 — the build

**Published artifact:** https://claude.ai/artifact/P9qNugevXXYMYgao9UM7fB (private to the owner).
**Source:** `docs/keyword-explorer/app/` (`index.html`, `styles.css`, `js/`). Republish from there.
Declared capabilities: `sample` (ask Claude) and `downloads` (CSV save).

**Design.** Layout patterns follow the structure of the Fabric product page: sticky header, announcement
strip, hero with the form on a green-to-blue gradient panel, alternating white and grey bands, bordered
8px cards, 4px rectangular buttons, a tab row with a preview panel, an icon-row "How it works" list, a
dark footer. The page fetch returned structure only (no colours or fonts), so type and colour use
Segoe UI with an Open Sans fallback and Fluent-style blues. No Microsoft names, logos or imagery are used.
Light and dark themes are both defined.

**Flow as built.**
1. Form 1: the four numbered questions, plus an optional "About your site" box (prefilled for Scale to
   Thrive, because Claude cannot look a site up).
2. Stage 1: 3 Claude calls (competitors; five clusters of six keywords; shortlist, structure, content plan,
   India vs worldwide, priorities, title and meta). Each step shows live progress and a Stop button.
3. Form 2: website URL, target market priority (only when geography is India + Worldwide), keyword data
   source (estimated, or upload an Ahrefs CSV).
4. Stage 2: estimated mode is 4 calls (SERP validation; two expansions to 60 keywords in six clusters; URL
   map, roadmap, KPIs, recommendation). CSV mode is 3 or 4 calls (the file's numbers are kept as exported).
   The final priority list, India/worldwide effort split and final assessment tiles are computed in the page.

**Decisions made while building (change any of them).**
- The main table has the nine requested columns plus Score and P1–P4 priority.
- "Keyword difficulty: All levels" and "Search volume: All levels" became client-side filters on the stage 2
  database (with intent, priority and keyword search), since no filter step was seen in the references.
- The same keyword keeps one set of numbers across stages: stage 2 only adds new keywords.
- Competitor and SERP validation is labelled "Claude's knowledge" because Claude cannot browse.
- Saved runs live in this browser's localStorage. Sample report and saved runs use no Claude calls.

**Verified:** a browser test with a stand-in for Claude covered the full run (7 calls plus a retry), the
failed-step retry, stage 2 in both modes, filters, sorting, CSV copy and download, saved runs and a mobile
width. **Not verified:** real calls to Claude from the published page (the consent prompt and real
replies), and real Ahrefs exports (the CSV test used a synthetic UTF-16 tab-separated file; CPC units in
real exports are assumed to be USD).

### Addition 9 — Stage 3: SEO strategy (references 22 to 26)

Owner note: "final steps you need to add-on, save it in references." Same ChatGPT conversation, after
stage 2. **Not built yet.** The screenshots stop part-way through section 4, so Stage 3 is only partly
captured.

References: [`22`](references/22-chatgpt-stage3-header-and-filtering-methodology.webp) (header, section 1),
[`23`](references/23-chatgpt-stage3-top-20-targets.webp) (section 2),
[`24`](references/24-chatgpt-stage3-parent-topics.webp) (section 3),
[`25`](references/25-chatgpt-stage3-cluster-mapping.webp) (section 3 detail),
[`26`](references/26-chatgpt-stage3-cannibalization.webp) (section 4).

#### Stage 3 section outline (as known)

| # | Section | Captured |
|---|---------|----------|
| – | Header: "Stage 3 – Scale to Thrive SEO Strategy", subtitle, badges, objective | yes |
| 1 | Filtering methodology | yes |
| 2 | Top 20 keyword targets – filtered database | rows 1–15 |
| 3 | Parent topics and keyword clustering, then detailed primary and secondary mapping | table, clusters 1–2 (2 cut off) |
| 4 | Keyword cannibalization analysis | risks table; "Proposed cannibalization control" block not visible |
| 5+ | unknown (the subtitle promises "content-gap analysis") | no |

#### Header

Title **"Stage 3 – Scale to Thrive SEO Strategy"**, subtitle **"Low-KD keyword targeting and content-gap
analysis"**. Three pills: green **Low-KD first**, blue **India + Worldwide**, grey **60 existing keywords**.
Then: "**Primary objective:** Build organic brand visibility for Scale to Thrive while attracting relevant
students, graduates and aspiring IT professionals." and "This stage converts the previous 60-keyword
database into an actionable SEO targeting strategy."

The **"Low-KD first"** pill implies the user chose a strategy before this stage. No screenshot shows that
choice (see open questions).

#### 1. Filtering methodology

"I'll prioritize keywords using these criteria:" Table **Parameter | Target**:

| Parameter | Target |
|-----------|--------|
| Estimated KD | 0–35 initially |
| Search volume | Any volume, including long-tail |
| Search intent | Informational and relevant commercial |
| Brand relevance | High |
| Competition | Prefer specific, underserved queries |
| Geography | India + worldwide |

Then: "One important distinction: a low KD estimate does not guarantee an easy ranking. Google competition
depends on the actual SERP, domain authority, content quality, topical authority and search intent."
A further note begins "Also, because the website URL is not available, the cannibalization checks below
are proposed keyword-…" and is cut off. It says the checks work from keywords, not from a real site.

#### 2. Top 20 keyword targets – filtered database

Note: "All search volumes, KD and CPC figures are estimates carried forward from Stage 2. Global volume
includes India. Opportunity scores are analyst-assigned." Columns: **# | Primary keyword | India SV |
Global SV | KD est. | CPC est. | Intent | Score**. Rows 1–15 are visible (16–20 are not):

| # | Primary keyword | India SV | Global SV | KD est. | CPC est. | Intent | Score |
|---|-----------------|----------|-----------|---------|----------|--------|-------|
| 1 | scale to thrive | 0–10 | 0–10 | 0–5 | $0.05–0.30 | Nav | 95 |
| 2 | scale to thrive program | 0–10 | 0–10 | 0–5 | $0.05–0.30 | Nav | 94 |
| 3 | scale to thrive training | 0–10 | 0–10 | 0–5 | $0.10–0.50 | Comm | 93 |
| 4 | scale to thrive IT program | 0–10 | 0–10 | 0–5 | $0.10–0.50 | Comm | 92 |
| 5 | Python and Linux course | 10–100 | 100–1K | 20–35 | $0.30–1.50 | Comm | 91 |
| 6 | Python basics for IT jobs | 10–100 | 100–1K | 20–35 | $0.20–1.00 | Info | 90 |
| 7 | Python practical training | 10–100 | 100–1K | 20–35 | $0.30–1.50 | Comm | 89 |
| 8 | Python automation engineer roadmap | 10–100 | 100–1K | 20–35 | $0.20–1.00 | Info | 89 |
| 9 | hands-on IT training | 10–100 | 100–1K | 20–35 | $0.30–1.50 | Comm | 89 |
| 10 | practical IT training for freshers | 10–100 | 100–1K | 20–35 | $0.30–1.50 | Comm | 88 |
| 11 | Linux course for freshers | 10–100 | 100–1K | 20–35 | $0.30–1.50 | Comm | 88 |
| 12 | junior system administrator skills | 10–100 | 100–1K | 20–35 | $0.20–1.00 | Info | 88 |
| 13 | Python REST API project | 10–100 | 100–1K | 25–40 | $0.20–1.00 | Info | 88 |
| 14 | IT course for non-IT graduates | 100–1K | 1K–10K | 25–40 | $0.30–1.50 | Comm | 87 |
| 15 | Linux automation for beginners | 10–100 (partly hidden) | 100–1K | 20–35 | $0.20–1.00 | Info | 87 |

Branded terms sit at the top, with a note (partly cut off) that they are fine from a competition view but
"won't necessarily bring new visitors until people know the brand." The table is a **selection from the
60-keyword database** (the badge says "60 existing keywords"), using KD around 0–35 and brand relevance.
The numbers differ in places from stage 1 and 2 for the same keyword (for example "Python and Linux course"
was KD `25–45` earlier, `20–35` here), which is the drift already noted in Addition 6.

#### 3. Parent topics and keyword clustering

"The 20 priority keywords should be organized into six parent topics." Table **Parent topic | Primary
keyword | Secondary keywords | Recommended content**:

| Parent topic | Primary keyword | Secondary keywords | Recommended content |
|--------------|-----------------|--------------------|---------------------|
| Brand identity | Scale to Thrive | Program, training, IT program | Brand landing page |
| Fresher training | Practical IT training for freshers | Hands-on IT training, industry-ready training | Program page |
| Python + Linux | Python and Linux course | Python basics for IT jobs, Python practical training | Curriculum page |
| Linux automation | Linux course for freshers | Linux automation, Shell scripting | Linux learning page |
| Career development | IT career roadmap for freshers | Python automation engineer roadmap, junior sysadmin skills | Career roadmap |
| Practical projects | Python REST API project | Python Linux automation | Project tutorials |

**Detailed primary and secondary keyword mapping.** Lead-in: "This is the proposed hierarchy. A secondary
keyword should support the primary topic rather than automatically receive a separate page." Then one
bordered card per cluster, each with a title, a green pill saying how many pages it gets, the primary
keyword in code formatting, and a bulleted secondary list:

- **Cluster 1 – Scale to Thrive brand** (pill: *One landing page*). Primary: `scale to thrive`. Secondary:
  scale to thrive program · training · IT program · for freshers · course · curriculum.
- **Cluster 2 – Practical IT training** (pill: *One core landing page*). Primary: `practical IT training
  for freshers`. Secondary starts: hands-on IT training · industry ready training for freshers · … (cut off).
- Clusters 3 to 6: not captured.

#### 4. Keyword cannibalization analysis

"This is one of the most important parts of Stage 3." Definition: "Keyword cannibalization happens when
multiple pages on the same website compete for essentially the same search intent." Table **Potential
cannibalization risks**, columns **Page A | Page B | Risk | Recommended action**:

| Page A | Page B | Risk | Recommended action |
|--------|--------|------|--------------------|
| Python course | Python practical training | High | Combine into one Python landing page |
| IT training for freshers | Practical IT training for freshers | High | Use one primary landing page |
| Scale to Thrive course | Scale to Thrive training | High | One branded program page |
| Linux course | Linux training for beginners | High | Consolidate unless SERPs differ |
| Linux automation | Shell scripting course | Medium | Separate only with distinct learning objectives |
| IT career roadmap | Python automation roadmap | Medium | General career page + focused role guide |
| Python projects | Python REST API project | Low–Medium | Parent projects page + dedicated tutorial |

Next heading: **"Proposed cannibalization control"**, followed by a code block labelled "Plain text" with
copy and wrap icons. Its contents are not visible.

#### What Stage 3 adds, and how it could be built (interpretation, to confirm)

- **Most of it can come from data the app already has.** The top 20 is a filter and sort of the stage 2
  database (KD up to about 35, high brand relevance, ordered by Score). That can be calculated in the page
  at no Claude cost. Parent topics, the keyword hierarchy, cannibalization risks and any content-gap
  analysis need Claude, probably 1 or 2 more calls.
- **New tables:** methodology (Parameter | Target), top 20 (Score-ranked), parent topics (4 columns),
  per-cluster primary/secondary cards with a pages-per-cluster pill, cannibalization risks (4 columns,
  Risk as a coloured level), and a copyable plain-text control block.
- **Keep the proposed-not-audited wording.** Cannibalization is checked between proposed pages, since no
  website URL was given. If a URL is supplied, the app still cannot crawl it.
- **Estimates should stay stable across all three stages.** Stage 3 is a selection from stage 2, so it
  should reuse the same numbers rather than ask Claude to restate them.
- **The usage text must change.** "About 7 calls per full run" would become about 9 with Stage 3.

#### Open questions

1. **How is Stage 3 started, and where does "Low-KD first" come from?** The badge suggests a choice made
   after stage 2, probably in the part of stage 2 after "My recommendation" (cut off in reference 21).
   Please send the screenshot of the end of stage 2 and any form that follows it.
2. **What comes after "Proposed cannibalization control"?** The subtitle mentions content-gap analysis,
   which has not appeared yet. Please send the rest of Stage 3, including its ending.
3. **Rows 16–20 of the top 20, cluster 2's secondary list, and clusters 3–6** are not captured.

### Addition 10 — final reference, Stage 3 and the PDF report (built)

**Reference 27** ([`27`](references/27-chatgpt-stage3-competitor-content-gap.webp)) is the last screenshot,
sent three times (files 27, 28 and 29 are identical; one copy is kept). It shows **Stage 3, section 5,
"Competitor content-gap analysis"**: a note that it is "a qualitative competitor-content analysis, not a
verified Ahrefs Content Gap report or exhaustive top-10 SERP comparison", then "Competitor observations",
a numbered list of cards. Each card has a rounded **logo tile**, the **organisation name as a link**, a
one-sentence description, **"Opportunity:"** with a source chip, and a **"View … ↗"** link. Three cards
are visible: NIELIT, AMD Academy and a third headed "SCALE Tech School" whose logo reads "SCALER School of
Technology". The third card's opportunity text is cut off.

**What was added to the app** (published to the same artifact; source in `app/`):
- **Stage 3 form.** After stage 2, a "Strategy focus" choice: Low-KD first (default, as in the reference),
  Volume first, or Balanced. The reference shows "Low-KD first" as a badge but not the choice, so the
  two other options are my interpretation.
- **Stage 3 sections:** filtering methodology; top 20 targets; parent topics with a primary and secondary
  keywords per cluster; cannibalization risks and a copyable control checklist; competitor content-gap
  analysis; content gaps to fill; final recommendations.
- **Cost:** the top 20 and the methodology are calculated in the page (KD limit by focus, at most 5 keywords
  per cluster, ordered by Score). Stage 3 adds **2 Claude calls**, so a full run is about **9 calls**.
- **Competitors:** name, a link, a logo and an opportunity. Claude cannot browse and the page cannot load
  remote images, so **logos start as drawn initials** and links are only the organisation's main address
  when Claude is certain of it (otherwise blank). Each card has "Edit link and logo": paste a link and upload
  the real logo (PNG, JPG, SVG or WebP, shrunk to 200 px and kept in the saved run). Both appear in the PDF.
- **PDF report (landscape A4, built in the browser).** Cover with summary and configuration; competitor
  landscape and SERP validation; competitor profiles with logo, name, clickable link and opportunity; the
  keyword database by cluster with all nine columns plus Score and Priority; opportunity shortlist, final
  priority list and the stage 3 top 20; site structure, URL map, parent topics; cannibalization risks and
  control checklist; content plan, India vs worldwide, on-page priorities, title and meta; content gaps;
  90-day roadmap and KPIs; final recommendations; metric verification status. It uses jsPDF 3.0.4 and
  jspdf-autotable 5.0.7 from jsDelivr, and saves through the `downloads` capability.
- **Sample PDF:** [`sample-report.pdf`](sample-report.pdf) is the PDF built from the sample data (18
  pages). Its numbers are illustrative, and its logos are the drawn initials.

**Also fixed while testing:** replacing a competitor card while its input was focused fired the change event
twice and threw an error; the swap now happens once.

**Verified:** the browser test with a stand-in for Claude covers stage 3 (2 calls, 9 in total), the saved and
restored stage 3 run, editing a competitor link and logo, and PDF generation (18 pages, checked page by
page). **Not verified:** real Claude calls from the published page; the PDF libraries loading from jsDelivr
in the Claude viewer (tests served them from a local copy); and saving a file through `downloads` in the
viewer (the test used a stand-in). Competitor names and links from Claude are unchecked, and its content-gap
comments are not based on reviewed pages.

### Addition 11 — more website types and objectives, and how the app adapts

**Added to form 1** (published to the same artifact):
- **Website type** (9 + Other): Blog / Information, Business, E-commerce, Educational, **SaaS / software
  product, Local business / services, News / media publication, Marketplace / directory, Non-profit /
  community**.
- **Primary objective** (8 + Other): Organic traffic, Lead generation, Conversions, Brand visibility,
  **Sign-ups or enrolments, Authority and topical coverage, Local visibility, Ad or affiliate revenue**.
- **Other** under each question reveals a short text field (2 to 60 characters). What is typed becomes the
  value sent to Claude and shown in the report badges and the PDF. It is remembered between visits.

**How the app changes with the choice** (`app/js/profiles.js` holds one profile per option; "Other" uses a
generic profile):
- **Every Claude prompt** gets two lines: what this kind of site needs, and what the objective rewards.
  The Score is therefore objective-aware (for example enrolments reward course and program keywords,
  local visibility rewards service-plus-place keywords, ad revenue rewards volume and Traffic Potential).
- **Competitors** (stages 1, 2 and 3) are chosen for the site type, for example software vendors and review
  sites for SaaS, or nearby competitors and map listings for a local business.
- **Cluster themes, site structure, content plan and on-page priorities** follow how that kind of site is
  organised; **the 8 KPIs** suit the objective and type (calls and direction requests for local, sign-ups
  for SaaS, donations for a non-profit, and so on).
- **Stage 3** recommends a strategy focus for the objective and preselects it (labelled "Recommended for
  your objective"): Low-KD first for brand visibility, enrolments, leads, conversions and local; Balanced
  for organic traffic and authority; Volume first for ad or affiliate revenue. The methodology table's
  "Search intent" and "Brand relevance" rows follow the objective as well.
- No new Claude calls: a full run is still about 9.

**Verified** with the browser test and a stand-in for Claude: all 10 and 9 radios appear; each profile's text
reaches the right prompts; the recommended focus and methodology change with the objective; Other is
validated, sent through, shown in the badges and the PDF, and restored after a reload; the earlier suites still
pass. **Not verified:** how well real Claude replies adapt to each profile. The guidance is wording in the
prompts, so it steers the output but does not guarantee it.
