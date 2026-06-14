# ResumeAI — Architecture

## How It Works

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER (page.tsx)                       │
│                                                                 │
│  [Company Name] [Job Description] [Resume LaTeX]                │
│                                                                 │
│  STEP 1: "Score Original Resume"                                │
│  STEP 2: "Tailor + Download"                                    │
└──────────┬──────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    STEP 1 — /api/score                           │
│                                                                  │
│  1. mammoth reads akshitha_project_portfolio.docx → plain text   │
│  2. Sends to NVIDIA Llama 3.3 70B:                               │
│       • JD (what the company wants)                              │
│       • Original LaTeX resume (what Akshitha has)               │
│       • Portfolio text (all 6 projects)                          │
└──────────┬───────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│              HOW KEYWORD MATCHING WORKS (inside AI)              │
│                                                                  │
│  JD keywords extracted:                                          │
│  "Python, LLMs, MLOps, FastAPI, NLP, Deep Learning, AWS..."     │
│                          │                                       │
│           ┌──────────────┴──────────────┐                       │
│           ▼                             ▼                        │
│   Found in Resume?                 Not in Resume?                │
│   → keyword_matches ✅              → keyword_gaps ❌            │
│   "FastAPI, LangChain,             "MLOps, AWS,                  │
│    RAG, pgvector..."                distributed training..."     │
│                                                                  │
│  ATS score = how many JD keywords are in resume (0–100)         │
└──────────┬───────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│           HOW RELEVANT PROJECT IS FOUND (inside AI)              │
│                                                                  │
│  Portfolio has 6 projects:                                       │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ 01 Legal Document Analysis  → FAISS, Gemini, RAG        │    │
│  │ 02 SAP Copilot              → RAG, FastAPI, Vector DB   │    │
│  │ 03 AI Ticket Routing ✅     → LangGraph, HITL, Redis    │    │
│  │ 04 Insurance Assistant      → RAG, Policy docs          │    │
│  │ 05 Demand Forecasting       → XGBoost, ARIMA, BI        │    │
│  │ 06 Medical Scribe           → NLP, PII masking          │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  AI compares JD requirements against each project's:            │
│    • tech stack   • outcomes/metrics   • domain                  │
│                                                                  │
│  For "AI Engineer building production LLMs + GenAI":            │
│  → Project 03 wins: LangGraph + HITL + Redis + 60% reduction    │
│    (most JD keywords overlap with this project's stack)         │
└──────────┬───────────────────────────────────────────────────────┘
           │  Returns: { ats_score, matches, gaps,
           │             relevant_project, relevant_project_details }
           ▼
┌──────────────────────────────────────────────────────────────────┐
│                      UI SHOWS STEP 1 RESULT                      │
│                                                                  │
│   Original ATS: 62/100                                           │
│   ✅ FastAPI  ✅ LangChain  ✅ NLP                               │
│   ❌ MLOps    ❌ AWS        ❌ distributed training              │
│                                                                  │
│   Most Relevant Project: AI Ticket Routing & Resolution          │
│   "LangGraph HITL, Redis Streams, 60% reduction..."             │
└──────────┬───────────────────────────────────────────────────────┘
           │ User clicks "Step 2 — Tailor + Download"
           ▼
┌──────────────────────────────────────────────────────────────────┐
│                   STEP 2 — /api/tailor                           │
│                                                                  │
│  Sends to NVIDIA Llama 3.3 70B:                                  │
│    • Original LaTeX resume                                       │
│    • JD (keyword targets)                                        │
│    • relevant_project_details (from Step 1)                      │
│    • original_ats_score (so AI knows how much to improve)        │
│                                                                  │
│  AI rewrites the resume:                                         │
│    Summary  → mirrors JD language ("production AI/ML", "GenAI") │
│    Skills   → reorders to put JD matches first                   │
│    Bullets  → rephrases using exact JD keywords                  │
│    Projects → adds metrics from relevant project                 │
│                                                                  │
│  Returns: COMPLETE tailored LaTeX + after ATS score             │
└──────────┬───────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│                   STEP 2 — /api/compile                          │
│                                                                  │
│  POST tailored LaTeX → latex.ytotech.com (free online TeX Live)  │
│  Receives PDF binary back                                        │
│  Filename: akshitha_coderound_ai.pdf                             │
└──────────┬───────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│                      UI SHOWS STEP 2 RESULT                      │
│                                                                  │
│   Before: 62 ──→ After: 84                                       │
│   ✅ MLOps now mentioned  ✅ GenAI added  ✅ inference pipeline  │
│   Tailored LaTeX (editable)                                      │
│   [Download akshitha_coderound_ai.pdf]                           │
└──────────────────────────────────────────────────────────────────┘
```

## File Map

```
job_automation/
├── app/
│   ├── page.tsx                  ← UI: company name, JD, resume, results
│   └── api/
│       ├── score/route.ts        ← Step 1: score + find relevant project
│       ├── tailor/route.ts       ← Step 2: tailor LaTeX using project details
│       └── compile/route.ts      ← Step 2: compile LaTeX → PDF via ytotech
├── lib/
│   ├── claude.ts                 ← AI functions: scoreResume(), tailorResume()
│   ├── resume.ts                 ← Default LaTeX resume (Akshitha's)
│   ├── portfolio.ts              ← Reads akshitha_project_portfolio.docx
│   ├── pdf-extract.ts            ← Extracts text from uploaded PDF resumes
│   └── latex-patch.ts            ← (unused) surgical LaTeX patch utilities
├── akshitha_project_portfolio.docx  ← 6 projects, read server-side by mammoth
└── .env.local                    ← NVIDIA_API_KEY (gitignored)
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 App Router, React, Tailwind CSS |
| AI Model | NVIDIA Llama 3.3 70B (free, via integrate.api.nvidia.com) |
| Portfolio parsing | mammoth (docx → plain text) |
| PDF compilation | latex.ytotech.com (free online TeX Live) |
| LaTeX resume | Custom template with CormorantGaramond, fontawesome5 |
