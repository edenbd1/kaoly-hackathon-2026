# Brévane 2.0 — Le Cerveau

> **One-line pitch:** Brévane already earns the money it needs to survive the court plan — it just lets it leak. Le Cerveau reconciles Paris + Lyon into one brain, puts a number on every leak (**€705k/yr of P&L, €1.94M of overdue cash**), turns each leak into a one-tap action for the person who owns it, and gives the van technician a French voice-first round sheet that stops the leaks at the source.

| Field | Details |
|---|---|
| **Team Name** | **Eden & Nada** |
| **Builders (2)** | [edenbd1](https://github.com/edenbd1) · [nadaamd](https://github.com/nadaamd) |
| **Live App URL (1-click)** | **__LIVE_URL__** |
| **Demo Link** | **__DEMO_URL__** |
| **AI Agent Orchestration Chart** | [Section 5](#5-ai-workflow--orchestration-chart) (+ uploaded on BuilderBase) |

> **Judge 1-click access:** no login. `/` = CEO "Lundi matin" board · `/tournee` = technician phone view (open it on a phone) · `/sources` = methodology.

| CEO « Lundi matin » | Agent du lundi (10 warranty claims in 11 s) | Technician phone |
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
| CEO: *« Je suis sûre qu'on facture tout ce qu'on fait. »* | **3,180 billable visits were never invoiced** (€164k Paris, **€528k Lyon = 28% of Lyon's billable work**). 346 can still be invoiced before the 6-week cut-off. |
| Lyon director: *« On a deux fois moins de revisites qu'à Paris. »* | Return-visit ratio **35.7% Lyon vs 35.1% Paris**. First-visit fix is 68–69% on both sites (Ops director said 80%, IDF dispatcher said 9/10). |
| CODIR: *« Trois clients Confort menacent de ne pas renouveler. »* | **207 express-renewal contracts already died** because the renewal proposal was never sent (173) or sent < 1 month before expiry — €285k of recurring revenue. 75 more expire within 90 days with no proposal sent. |
| Warranty buyer: *« J'ai l'impression qu'on en rate la moitié. »* | Worse: **71%** of eligible parts never claimed. Claim rate 52% for Polarys (5-min portal) vs 22% for PDF-form brands. 3,638 Lyon breakdowns have no equipment ID at all → warranty unverifiable. |
| Lyon dispatcher: *« On facture parfois le déplacement à des clients Confort et ils râlent. »* | **386 invoices (€75k) sent to contract customers who owed nothing — 100% in Lyon**, incl. 132 Premium customers. |
| CFO: *« Notre DSO tourne autour de 50 jours. »* | **DSO is 68 days**; €1.94M TTC overdue; 814 small invoices (< €500) never chased once. Chains are *not* the problem (€177k). |
| Field sales: *« Je ne sais pas quels clients ont trois pannes par an sans contrat. »* | **1,967 such customers**; 736 already paid more in repairs than a Confort contract would cost. |

Every number above is recomputed live by `pipeline/` from the raw French exports (both `,` Paris and `;`/BOM/French-decimal Lyon files). Our billing model recomputes the amount of the **34,863 invoiced visits** with a median ratio of **1.00** and **95.9% of invoices reproduced to within 1%** (Paris 98.3%, Lyon 85.8%) — `pipeline/validate.py` is a gate that `build.py` runs before computing any leak — so when it says a visit is missing, it is missing.

---

## 2. What we built

1. **One brain for two companies** (`pipeline/`): Paris (Sellsy/Sage/app) and Lyon (EBP/paper/Excel) visits, invoices, contracts, equipment, parts, emails, Teams and calls unified; contract coverage resolved at the visit date; the 2026 rate card and contract rules encoded.
2. **"Lundi matin" (CEO, `/`)**: every leak ranked in €, split honestly into *P&L lost every year* vs *one-shot cash* vs *new revenue* vs *disputes we cause*, measured against the €1M court target. Each card shows "ce qu'on nous a dit" vs "ce que disent les données", the method and source files.
3. **« Agent du lundi » + one-tap actions for the owner of each leak**: for any row (a forgotten visit, a warranty part still inside its 60-day window, a contract about to expire, an overdue invoice, an out-of-contract R404A cold room overdue for its leak check…) the agent drafts the invoice / claim / renewal proposal / reminder / credit note in French, grounded only on that row. The agent button processes up to 10 actionable rows of a leak at once (3 in parallel, live per-row status) and reports the € covered and the human minutes saved, using the per-task durations staff gave in their interviews (`web/lib/temps.ts`).
4. **"Ma tournée" (technician, `/tournee`)**: the real Dec 1–5 schedule (190 jobs, 59 techs, Paris + Lyon). Per job, only what matters: *bill or don't bill* (from the live contract), *warranty — keep the old part*, *F-gas check due*, *likely parts vs what's in my van*. A big 🎤 button: the tech dictates in French, the AI turns it into a clean job report, parts and an SMS for the customer — and **the invoice lines are computed deterministically server-side** from the contract and rate card (the LLM never computes money).

---

## 3. Test it in 60 seconds

1. Open **__LIVE_URL__** → the €705k/yr P&L leak vs the €1M court target. Open *Interventions jamais facturées* → click **Générer la facture** on a row still before its deadline.
2. Open **__LIVE_URL__/tournee** on a phone → pick a technician → open a job → tap 🎤 and say e.g. *« Ventilateur évaporateur HS, remplacé, 1h15 sur place, tout refroidit »* → see the report, the parts, and the computed invoice (or "rien à facturer" for a Premium customer).
3. Open **__LIVE_URL__/sources** → method and exact source files per number.

---

## 4. Business value & vision

- **Monday morning, zero hires:** €705k/yr of P&L already earned and leaking (unbilled visits €347k/yr, lost renewals €132k/yr, return visits caused by a 2019 van kit €197k/yr, warranty credits, ETA calls) + €1.94M overdue cash to collect. A new 11-part van kit fits under the court's €10k capex ceiling (€9.8k for 62 vans).
- **New revenue lines Brévane 1.0 never asked for:** 3,747 out-of-contract machines are legally due an F-gas leak check nobody offered (€536k of flat fees); 1,967 repeat-breakdown customers to convert to contracts.
- **Beyond Brévane:** the same three layers (reconcile messy tools → price every leak → hand the fix to the human who owns it, in their language) apply to any field-service SMB — which is Kaoly's loop.

---

## 5. AI workflow & orchestration chart

```mermaid
flowchart TD
    subgraph D["1 · Discovery (Claude Code, Opus 5.5 orchestrator)"]
        RAW["Raw French data room<br/>20 CSV/JSONL · 13 memos · 15 interviews"]
        READ["Read every memo & interview<br/>extract claims to verify"]
        PROF["pandas profiling<br/>Paris ',' vs Lyon ';' + BOM + French decimals"]
        RAW --> READ & PROF
    end
    subgraph M["2 · Billing model + validation gate"]
        BASE["base.py: unified Paris+Lyon visits<br/>contract coverage at visit date + 2026 rate card"]
        CAL{"Recompute 34,863 billed visits<br/>median ratio = 1.00 ?"}
        PROF --> BASE --> CAL
    end
    subgraph P["3 · Parallel forked subagents (same context, own files, own commits)"]
        A1["Orchestrator<br/>billing leaks: unbilled, wrongful billing,<br/>warranties, renewals"]
        A2["Fork · Ops analyst<br/>F-gas, van kit, receivables,<br/>contract prospects, calls"]
        A3["Fork · Field data<br/>Dec 1-5 round sheets for 59 techs"]
        A4["Fork · Frontend<br/>Next.js CEO board + mobile tech app + AI routes"]
        CAL -->|pass| A1 & A2 & A3
        READ --> A1 & A2
    end
    subgraph V["4 · Verification"]
        X["Orchestrator re-derives forks' key numbers independently<br/>(DSO 68 d, €1.94M overdue, F-gas counts)"]
        J["build.py → brain.json<br/>never sums P&L with one-shot cash"]
        A1 & A2 --> X --> J
    end
    subgraph R["5 · Runtime AI (in the product)"]
        GW["Vercel AI Gateway<br/>model chain: Claude Sonnet → Gemini 2.5 Flash → GPT-4.1-mini → …"]
        VO["🎤 French dictation → structured report<br/>(schema-constrained)"]
        BILL["Deterministic billing engine<br/>contract + rate card (no LLM math)"]
        DR["Grounded drafts: invoice, warranty claim,<br/>renewal, reminder, credit note"]
        GW --> VO --> BILL
        GW --> DR
    end
    J --> A4
    A3 --> A4
    A4 --> GW
    A4 --> DEP["Localhost QA → Vercel deploy at the end"]
```

- **Why this split:** money questions are answered by deterministic, validated code (the calibration gate must hit ~1.00 before any leak is computed); the LLM is used only where language is the problem — French dictation from a van, and French letters to customers/manufacturers.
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
