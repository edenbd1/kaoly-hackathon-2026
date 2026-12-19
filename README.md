<p align="center"><img src="web/public/brand/frima-tile.svg" width="72" alt="frima"></p>

# frima — the brain behind Brévane 2.0

> **One-line pitch:** Brévane already earns the money it needs to survive the court plan — it just lets it leak. frima reconciles Paris + Lyon into one brain, puts a conservative number on every leak (**€388k/yr of P&L already earned and lost, €1.94M of overdue cash, €209k/yr of staff time wasted on return visits and ETA calls, plus untapped revenue lines**), turns each leak into a one-tap action for the person who owns it, and gives the van technician a French voice-first round sheet that stops the leaks at the source.

| Field | Details |
|---|---|
| **Team Name** | **Eden & Nada** |
| **Builders (2)** | [edenbd1](https://github.com/edenbd1) · [nadaamd](https://github.com/nadaamd) |
| **Live App URL (1-click)** | **https://frima-brevane.vercel.app** |
| **Demo Link** | **__DEMO_URL__** |
| **AI Agent Orchestration Chart** | [Section 5](#5-ai-workflow--orchestration-chart) (+ uploaded on BuilderBase) |

> **Judge 1-click access:** no login. `/` = CEO « Lundi matin » board · `/tournee` = technician phone view (open it on a phone) · `/offre` = our priced proposal to the CEO · `/administrateur` = one-page H1 2027 cash view for the court administrator · `/sources` = methodology, trust panel, agent guardrails.

| CEO « Lundi matin » | Agent du lundi (10 warranty claims in 12 s) | Technician phone |
|---|---|---|
| ![](docs/demo/home.png) | ![](docs/demo/agent-garanties.png) | ![](docs/demo/tournee-dictee.png) |

Silent recordings: [desktop](docs/demo/lundi-matin-desktop.mp4) · [mobile](docs/demo/tournee-mobile.mp4)

---

## 1. The problem & who this is built for

Three humans, one brain:

- **Marion, CEO under court safeguard** — *« Ce que je veux, c'est qu'on me dise où on perd de l'argent, avec un chiffre, et ce que je fais lundi. »* She needs +€1M/yr net, with no hiring and no firing.
- **The van technician** (45 y.o. on average, a phone, no English) — doesn't know whether to bill the call-out fee, whether the part is under warranty, or whether the part is in the van.
- **The back-office owners** (billing, collections, contracts, warranties) — one person each, drowning, working "when there is time".

### What the raw data proves (vs. what people told the auditors)

| They said | The data says |
|---|---|
| CEO: *« Je suis sûre qu'on facture tout ce qu'on fait. »* | **1,596 billable visits were never invoiced** (€164k Paris, €186k Lyon over 24 months ≈ €176k/yr). 297 can still be invoiced before the 6-week cut-off. Conservative: 1,721 Lyon invoices carry no job-sheet reference, so we first attribute them to visits of the same client in the 75 days before — and give the benefit of the doubt. |
| Lyon director: *« On a deux fois moins de revisites qu'à Paris. »* | Return-visit ratio **35.7% Lyon vs 35.1% Paris**. First-visit fix is 68–69% on both sites (Ops director said 80%, IDF dispatcher said 9/10). |
| CODIR: *« Trois clients Confort ont menacé de ne pas renouveler. »* | **207 express-renewal contracts already died** because the renewal proposal was never sent (173) or sent < 1 month before expiry — up to €132k of annual fees lost in the last 12 months (€285k since 2024). 31% of renewals without a timely proposal are lost vs 11% when it goes out on time. 75 more expire within 90 days with no proposal sent. |
| Warranty buyer: *« J'ai l'impression qu'on en rate la moitié. »* | Worse: **72%** (183 of 255 eligible parts) never claimed. Claim rate 49% for Polarys (5-min portal) vs 25% for the PDF-form brands (Glacéo, Vulcane, Kalda). 3,638 Lyon breakdowns have no equipment ID at all → warranty unverifiable. |
| Lyon dispatcher: *« On facture parfois le déplacement à des clients Confort et ils râlent. »* | **up to 386 invoices (€75k) sent to contract customers who owed nothing — all in Lyon, 216 of them verified machine by machine**, incl. 132 invoices to 44 Premium customers. |
| CFO: *« Notre DSO tourne autour de 50 jours. »* | **DSO is 68 days**; €1.94M TTC overdue; 814 small invoices (< €500) never chased once. Chains are *not* the problem (€177k). |
| CFO note: *« Je n'ai pas de chiffre pour chacune. »* | **606 Lyon invoices leave out exactly the price of the parts written on the paper job sheet** — fitted, never billed: €120k over 24 months. (Other small gaps, above or below the rate card, are within model error and not counted.) |
| Field sales: *« Nos devis partent en 48 heures. Enfin, c'était le cas. »* | Median quote delay is 6 days. Acceptance is **42% when sent within 48 h vs 24% after 20 days**; 34 quotes (€528k) still not sent, the oldest requested on 02/10/2026. |
| CFO: *« Les chaînes nous financent pas, c'est nous qui les finançons. »* | It's not (only) the chains: **23 Lyon customers owe €395k TTC against €136k of authorised credit in EBP — and 20 of them were still dispatched in the last 90 days.** |
| Senior tech: *« Une machine à glaçons Glacéo, si c'est la pompe, je ne l'ai jamais sur moi. »* | From the customer's own words + the machine, our parts model puts the right part in its top 3 **67% of the time on 1,092 unseen breakdowns** (Sep–Nov 2026), vs 15% for a standard-kit logic. The tech leaves with it. |
| Field sales: *« Je ne sais pas quels clients ont trois pannes par an sans contrat. »* | **1,967 such customers**; 736 already paid more in repairs than a Confort contract would cost. |

Every number above is recomputed live by `pipeline/` from the raw French exports (both `,` Paris and `;`/BOM/French-decimal Lyon files). Our billing model recomputes the amount of the **34,863 invoiced visits** with a median ratio of **1.00** and **95.9% of invoices reproduced to within 1%** (Paris 98.3%, Lyon 85.8%) — `pipeline/validate.py` is a gate that `build.py` runs before computing any leak — so when it says a visit is missing, it is missing.

---

## 2. What we built

1. **One brain for two companies** (`pipeline/`): Paris (Sellsy/Sage/app) and Lyon (EBP/paper/Excel) visits, invoices, contracts, equipment, parts, emails, Teams and calls unified; contract coverage resolved at the visit date; the 2026 rate card and contract rules encoded. It also settles what the two companies disagree on: **37 Lyon customers re-created in the Paris CRM** (matched by SIRET — 11 have their contract only on the Lyon side, which is how Lyon ends up billing contract customers), 53 Paris SIRETs duplicated, and **2,874 Lyon paper sheets (22%) signed with initials shared by two technicians** (LMA, DDE) — 1,632 resolved automatically from the HR roster and the trade (kitchen vs refrigeration).
2. **"Lundi matin" (CEO, `/`)**: every leak ranked in €, split honestly into *P&L lost every year* vs *one-shot cash* vs *new revenue* vs *disputes we cause*. The safeguard plan asks for ≈€1M more *profit* per year; our estimated year-1 result is €174k (our assumptions, see `/offre`). Each card shows "ce qu'on nous a dit" vs "ce que disent les données", the method and source files.
3. **« Agent du lundi » + one-tap actions for the owner of each leak**: for any row (a forgotten visit, a warranty part still inside its 60-day window, a contract about to expire, an overdue invoice, an out-of-contract R404A cold room overdue for its leak check…) the agent drafts the invoice / claim / renewal proposal / reminder / credit note in French, grounded only on that row. The agent button processes up to 10 actionable rows of a leak at once (3 in parallel, live per-row status) and reports the € covered and the human minutes saved, using the per-task durations staff gave in their interviews (`web/lib/temps.ts`).
4. **"Ma tournée" (technician, `/tournee`)**: the real Dec 1–5 schedule (190 jobs, 59 techs, Paris + Lyon). Per job, only what matters: *bill or don't bill* (from the live contract), *warranty — keep the old part*, *F-gas check due*, *likely parts vs what's in my van*. Before leaving, an **« Avant de partir » brief**: this week alone it flags **33 return visits that were already done and resolved** (23 Paris certain + 10 Lyon probable) (a wasted trip each), **15 jobs « waiting for a part » that is already on the local warehouse shelf**, 69 jobs where another machine at the same site is overdue for its F-gas check, unpaid balances (35 jobs) and expired contracts to re-propose. (Paris duplicates are certain — same original visit; the 10 Lyon ones are probable — same customer, date and part.) A big 🎤 button: the tech dictates in French, the AI turns it into a clean job report, parts and an SMS for the customer — and **the invoice lines are computed deterministically server-side** from the contract and rate card (the LLM extracts what the tech said; money is computed by code, and a part the tech didn't clearly name is shown « à confirmer », never billed).

---

5. **Customer intake (`/client`)**: the bakery owner at 7:00 finds her business, dictates the breakdown; the AI only picks which of *her* machines and the priority — the engine answers what she'll pay under her contract, the guaranteed response time, the visit already booked (« Océane passe le 04/12 entre 13:30 et 15:30 » — no more « quand passe le technicien ? » calls), the parts to load, and, for repeat out-of-contract customers, the contract that would have cost less than what they paid.
6. **The offer (`/offre`, `/administrateur`)**: a contract Brévane can sign under safeguard — **0 € setup, no capex (nothing to submit under the €10k rule), 30 days free in « shadow » mode, then 15% of the HT actually cashed thanks to the tool (10% on collections, only on invoices nobody had chased) for 6 months, then €1,200/month cancellable monthly**. Year-1 ROI is computed live from the leaks with the assumptions on sliders; the administrator version shows cash by month for H1 2027 (the court asks for cash generated in the first half).
7. **Trust & guardrails (`/sources`)**: the validation gate is shown live with its biggest disagreements (clickable); a **« tests pièges » button runs 13 real checks** of the engine and parsers (Premium → 0 €, Confort return → parts only, Lyon `1 140,00`, mixed dates, unnamed part → not billed…) and shows PASS/FAIL with timings; a permission matrix shows that no agent can compute an amount or send anything; an audit journal records every agent run.

8. **Plugs into what they already use**: invoices export to Sage 100 (Paris) / EBP (Lyon) CSV, the job sheet is signed with a finger and printed, the dispatcher sends each technician's day brief through a prefilled WhatsApp link — nothing to install, no new ERP.
9. **`/demo`**: a guided 3-minute chain on a real job (PLAN-2026-0143) with a counter that only adds amounts the engine actually produced during the demo.

## 3. Test it in 60 seconds

1. Open **https://frima-brevane.vercel.app/demo** → the guided 3-minute chain on a real job, with a counter that only adds amounts the engine produced.
2. Open **https://frima-brevane.vercel.app/lundi** → the leaks of the week → **Préparer les documents** (drafts; every € computed by code).
3. Open **https://frima-brevane.vercel.app/tournee** on a phone → pick a technician → open a job → tap 🎤 and say e.g. *« Ventilateur évaporateur HS, remplacé, 1h15 sur place, tout refroidit »* → see the report, the parts, and the computed invoice (or "rien à facturer" for a Premium customer).
4. Open **https://frima-brevane.vercel.app/sources** → method, source files per number, and **Lancer les tests pièges** (13 live checks).

---

## 4. Business value & vision

- **Monday morning, zero hires:** €388k/yr of identified leaks (partly revenue such as contract fees, not all profit) (unbilled visits €176k/yr, lost renewals €132k/yr, parts fitted but left off the invoice €60k/yr, warranty credits €21k/yr) + **€1.94M of overdue invoices** to collect (814 small ones never chased once; DSO 68 days → 45 would free ≈ €1.06M once). Return visits cost €197k/yr of technician time; an 11-part 2027 van kit (€9.8k for 62 vans, under the court's €10k capex ceiling) removes 471 of them.
- **≈€174k recoverable in year 1** (our assumptions, fees deducted, see `/offre`) against the ≈€1M extra profit the safeguard plan asks for — the rest has to come from selling, not cutting.
- **New revenue lines Brévane 1.0 never asked for:** 3,747 out-of-contract machines are overdue for a legally required F-gas leak check (€536k of flat fees to offer now; 298 contract machines overdue are a DREAL compliance risk); repeat-breakdown customers to convert to contracts — 736 of them would save money on a Confort contract (secured recurring revenue, not extra revenue).
- **Beyond Brévane:** the same three layers (reconcile messy tools → price every leak → hand the fix to the human who owns it, in their language) apply to any field-service SMB — which is Kaoly's loop.

---

## 5. AI workflow & orchestration chart

(PNG version for BuilderBase: [`docs/ai-orchestration-chart.png`](docs/ai-orchestration-chart.png))

```mermaid
flowchart TD
    subgraph D["1 · Discovery — Claude Code (Opus 5.5) as orchestrator"]
        RAW["Raw French data room<br/>20 CSV/JSONL · 13 memos · 15 interviews"]
        READ["Read every memo & interview<br/>→ list of claims to test"]
        PROF["pandas profiling<br/>Paris ',' vs Lyon ';' + BOM + French decimals + mixed dates"]
        RAW --> READ & PROF
    end
    subgraph G["2 · Deterministic core + validation gate"]
        BASE["base.py — one visit table for 2 companies<br/>contract active at visit date + 2026 rate card"]
        GATE{"validate.py<br/>reproduce 34,863 real invoices<br/>95.9% exact to 1% ?"}
        PROF --> BASE --> GATE
    end
    subgraph P["3 · Parallel forked subagents (shared context, own files, own commits)"]
        A1["Orchestrator<br/>billing leaks"]
        A2["Fork · ops analyst<br/>F-gas, van kit, receivables, prospects, calls"]
        A3["Fork · field data<br/>Dec 1-5 round sheets + pre-visit brief"]
        A4["Fork · frontend<br/>Next.js: CEO board, tech app, client, offer"]
        GATE -->|PASS| A1 & A2 & A3
        READ --> A1 & A2
    end
    subgraph V["4 · Adversarial verification loop (fresh agent, no shared context)"]
        FC["Fact-check agent re-derives every README number<br/>from raw data with its own code"]
        FIX["Round 1: Lyon invoices without job-sheet ref → €528k → €186k<br/>date-format bug · labour time ≠ cash<br/>Round 2: fee base TTC→HT, quote uplift by value"]
        A1 & A2 & A3 --> FC --> FIX --> A1
    end
    subgraph M["5 · Market watch (read-only agent)"]
        MW["Scans public competitor repos via gh<br/>→ gaps: priced offer for the CEO, trust panel,<br/>pre-visit brief, customer intake"]
    end
    MW --> A4
    subgraph R["6 · Runtime AI inside the product"]
        GW["Vercel AI Gateway<br/>model chain: Claude Sonnet → Gemini 2.5 Flash → GPT-4.1-mini → …"]
        VO["🎤 technician dictation → structured report"]
        CI["🎤 customer request → machine + priority"]
        DR["Agent du lundi → French drafts"]
        ENG["Deterministic engine<br/>all € amounts, contract rules, ETA"]
        GW --> VO & CI & DR
        VO & CI & DR --> ENG
    end
    FIX --> J["build.py → brain.json · tournee.json · clients.json · meta.json"]
    J --> A4 --> GW
    A4 --> QA["Headless browser QA (desktop + phone) → recorded walkthrough"]
    QA --> SHIP["Public fork + Vercel"]
```

- **Why this split:** every euro is computed by deterministic, validated code (the calibration gate must pass before any leak is computed; draft amounts are injected by the server, the model only writes the French text around them); the LLM is used only where language is the problem — French dictation from a van, and French letters to customers/manufacturers. Every draft is a brouillon a human validates; the agent never contacts anyone.
- **We audited ourselves:** an independent agent with no shared context re-derived every README number from raw data. It caught 1,721 Lyon invoices with no job-sheet reference (our unbilled figure dropped from €528k to €186k), a mixed-format date bug in warranty dates, and a van-kit figure that was labour time, not cash. All fixed — the smaller, defensible numbers are the ones shipped.
- **How we avoided slop:** every leak ships its `method` + exact source files; interview claims are quoted verbatim and confronted with a number; the orchestrator re-computed the forks' headline figures from scratch before merging.
- **Runtime model chain:** `web/lib/ai.ts` tries Claude Sonnet first, then rotates through Gemini 2.5 Flash, GPT-4.1-mini, GPT-5-mini and Gemini Flash Lite on the same AI Gateway (refused or rate-limited models are skipped with a cooldown); every response shows which model actually answered (no hidden mocks).
- **Parallelism:** 3 forked subagents built the ops analyses, the technician dataset and the frontend while the orchestrator did the billing leaks; each committed only its own files.

---

## Repo map

| Path | What |
|---|---|
| `pipeline/load.py`, `base.py` | French CSV loaders, unified Paris+Lyon visit table, contract coverage, rate-card billing model |
| `pipeline/leaks_billing.py`, `leaks_ops.py` | The 9 leaks, each with method, sources, quote vs data, and top actionable rows |
| `pipeline/tournee.py` | Technician round sheets for Dec 1–5 |
| `pipeline/build.py` | Runs everything → `web/data/brain.json` |
| `web/` | Next.js app (CEO board, technician app, AI routes) |
| `data/` | Organizer synthetic data room (unchanged) |

Rebuild: `python3 pipeline/build.py && python3 pipeline/tournee.py`.

*100% synthetic data provided by the organizers. No one in the dataset is ever contacted; customer phone numbers are stripped from the app data.*
