# Keyword Explorer — requirements & references

**Status: collecting requirements. Nothing is built yet.** The owner will add more
detail about the questions it asks and the results it returns before the build starts.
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

The screenshot is cut off after section 1, so later sections are unknown. More to come.

## Open questions (to settle before building)

- **Where do the numbers come from?** Ahrefs-grade volume/KD/CPC/traffic potential need a
  real data source (Ahrefs or DataForSEO API, or a CSV export the user pastes in).
  Without one, values are estimates and the UI must label them that way — the second
  reference does exactly this, and we should keep that labelling.
- Which columns can be computed from live search results (intent, SERP opportunities,
  ranking difficulty) versus needing an external provider (volume, KD, CPC, global
  volume, traffic potential)?
- How many keywords per run, and should results be sortable, filterable, exportable (CSV)?
- Should earlier runs be saved between visits?

## Additions

_(none yet — add new references and requirements here)_
