'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  SparklesIcon, DownloadIcon, CopyIcon, TrendingUpIcon,
  BuildingIcon, FileTextIcon, ChevronRightIcon
} from 'lucide-react'
import { DEFAULT_RESUME_LATEX } from '@/lib/resume'

type Phase = 'idle' | 'scoring' | 'scored' | 'tailoring' | 'compiling' | 'ready' | 'error'

interface ScoreData {
  ats_score: number
  ats_reasoning: string
  keyword_gaps: string[]
  keyword_matches: string[]
  relevant_project: string
  relevant_project_details: string
}

interface TailorData {
  latex: string
  original_ats_score: number
  ats_score: number
  ats_reasoning: string
  keyword_gaps: string[]
  keyword_matches: string[]
}

const scoreColor = (n: number) => n >= 75 ? 'text-green-600' : n >= 50 ? 'text-amber-500' : 'text-red-500'
const scoreBg = (n: number) => n >= 75 ? 'bg-green-50 border-green-200' : n >= 50 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'

export default function Home() {
  const [companyName, setCompanyName] = useState('')
  const [jd, setJd] = useState('')
  const [latexInput, setLatexInput] = useState(DEFAULT_RESUME_LATEX)

  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [scoreData, setScoreData] = useState<ScoreData | null>(null)
  const [tailorData, setTailorData] = useState<TailorData | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)

  const canScore = companyName.trim().length > 0 && jd.trim().length > 0 && latexInput.trim().length > 0

  async function handleScore() {
    setPhase('scoring')
    setError(null)
    setScoreData(null)
    setTailorData(null)
    setPdfUrl(null)
    try {
      const form = new FormData()
      form.append('jd', jd)
      form.append('latex', latexInput)
      const res = await fetch('/api/score', { method: 'POST', body: form })
      if (!res.ok) throw new Error(await res.text())
      const data: ScoreData = await res.json()
      setScoreData(data)
      setPhase('scored')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Scoring failed')
      setPhase('error')
    }
  }

  async function handleTailor() {
    if (!scoreData) return
    setPhase('tailoring')
    setError(null)
    setTailorData(null)
    setPdfUrl(null)
    try {
      // Step 1: Tailor
      const form = new FormData()
      form.append('jd', jd)
      form.append('latex', latexInput)
      form.append('relevantProjectDetails', scoreData.relevant_project_details)
      form.append('originalAtsScore', String(scoreData.ats_score))
      const res = await fetch('/api/tailor', { method: 'POST', body: form })
      if (!res.ok) throw new Error(await res.text())
      const data: TailorData = await res.json()
      setTailorData(data)

      // Step 2: Auto-compile
      setPhase('compiling')
      const compileRes = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latex: data.latex, companyName }),
      })
      if (!compileRes.ok) {
        const body = await compileRes.json().catch(() => ({ error: 'Compile failed' }))
        throw new Error(body.error ?? 'Compile failed')
      }
      const blob = await compileRes.blob()
      setPdfUrl(URL.createObjectURL(blob))
      setPhase('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setPhase('error')
    }
  }

  function handleDownload() {
    if (!pdfUrl) return
    const safe = companyName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    const a = document.createElement('a')
    a.href = pdfUrl
    a.download = `akshitha_${safe}.pdf`
    a.click()
  }

  async function handleCopy() {
    if (tailorData) await navigator.clipboard.writeText(tailorData.latex)
  }

  const busy = phase === 'scoring' || phase === 'tailoring' || phase === 'compiling'

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="shrink-0 border-b border-border">
        <div className="flex h-12 items-center px-6 gap-3">
          <span className="text-sm font-semibold tracking-tight">ResumeAI</span>
          {phase === 'scoring' && <span className="text-xs text-muted-foreground animate-pulse">Scoring original resume against JD…</span>}
          {phase === 'tailoring' && <span className="text-xs text-muted-foreground animate-pulse">Tailoring resume with relevant project…</span>}
          {phase === 'compiling' && <span className="text-xs text-muted-foreground animate-pulse">Compiling PDF…</span>}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div className="flex w-[400px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-border p-5">

          {/* Company Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
              <BuildingIcon className="size-3" /> Company Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Google, Infosys, TCS…"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
            />
          </div>

          {/* Job Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
              <FileTextIcon className="size-3" /> Job Description
            </label>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the full job description here…"
              className="h-40 resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
            />
          </div>

          {/* Resume */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resume (LaTeX)</label>
            <textarea
              value={latexInput}
              onChange={(e) => setLatexInput(e.target.value)}
              className="h-48 resize-none rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-xs focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
            />
          </div>

          {/* Divider + buttons */}
          <div className="flex flex-col gap-2">
            {/* Step 1 */}
            <Button
              onClick={handleScore}
              disabled={!canScore || busy}
              variant={phase === 'scored' || phase === 'ready' ? 'outline' : 'default'}
              className="flex items-center gap-2 w-full"
            >
              <SparklesIcon className="size-4" />
              {phase === 'scoring' ? 'Scoring…' : 'Step 1 — Score Original Resume'}
            </Button>

            {/* Step 2 — only after scoring */}
            {(phase === 'scored' || phase === 'tailoring' || phase === 'compiling' || phase === 'ready') && (
              <Button
                onClick={handleTailor}
                disabled={busy || phase === 'ready'}
                className="flex items-center gap-2 w-full"
              >
                <ChevronRightIcon className="size-4" />
                {phase === 'tailoring' ? 'Tailoring…' : phase === 'compiling' ? 'Compiling PDF…' : 'Step 2 — Tailor + Download'}
              </Button>
            )}
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>

        {/* Right panel */}
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-6">

          {/* PHASE: scored — show original ATS + relevant project */}
          {(phase === 'scored') && scoreData && !tailorData && (
            <>
              {/* Original ATS */}
              <div className={`shrink-0 flex items-center gap-5 rounded-xl border px-5 py-4 ${scoreBg(scoreData.ats_score)}`}>
                <div className="flex flex-col items-center gap-0.5 min-w-[60px]">
                  <span className={`text-4xl font-bold tabular-nums ${scoreColor(scoreData.ats_score)}`}>{scoreData.ats_score}</span>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Original ATS</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium mb-1">vs {companyName} JD</p>
                  <p className="text-xs text-muted-foreground">{scoreData.ats_reasoning}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {scoreData.keyword_matches.map(k => (
                      <span key={k} className="rounded border border-green-200 bg-green-50 px-1.5 py-0.5 text-xs text-green-700">{k}</span>
                    ))}
                    {scoreData.keyword_gaps.map(k => (
                      <span key={k} className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-xs text-red-700 line-through decoration-red-400">{k}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Relevant project */}
              <div className="shrink-0 rounded-xl border border-border bg-card p-4">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Most Relevant Project for this JD</p>
                <p className="text-sm font-semibold mb-1">{scoreData.relevant_project}</p>
                <p className="text-xs text-muted-foreground">{scoreData.relevant_project_details}</p>
              </div>

              <p className="text-xs text-center text-muted-foreground">Click <strong>Step 2</strong> to tailor the resume and download PDF</p>
            </>
          )}

          {/* PHASE: ready — full results */}
          {tailorData && (phase === 'compiling' || phase === 'ready') && (
            <>
              {/* Before / After ATS */}
              <div className="shrink-0 flex items-stretch gap-3">
                <div className={`flex flex-[1] flex-col items-center justify-center gap-0.5 rounded-xl border px-4 py-3 ${scoreBg(tailorData.original_ats_score)}`}>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Before</span>
                  <span className={`text-3xl font-bold tabular-nums ${scoreColor(tailorData.original_ats_score)}`}>{tailorData.original_ats_score}</span>
                  <span className="text-[10px] text-muted-foreground">ATS Score</span>
                </div>
                <div className="flex items-center">
                  <TrendingUpIcon className="size-5 text-muted-foreground" />
                </div>
                <div className={`flex flex-[1] flex-col items-center justify-center gap-0.5 rounded-xl border px-4 py-3 ${scoreBg(tailorData.ats_score)}`}>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">After</span>
                  <span className={`text-3xl font-bold tabular-nums ${scoreColor(tailorData.ats_score)}`}>{tailorData.ats_score}</span>
                  <span className="text-[10px] text-muted-foreground">ATS Score</span>
                </div>
                <div className="flex flex-[2] flex-col justify-center gap-1.5 rounded-xl border border-border bg-card px-4 py-3">
                  <p className="text-xs text-muted-foreground">{tailorData.ats_reasoning}</p>
                  <div className="flex flex-wrap gap-1">
                    {tailorData.keyword_matches.map(k => (
                      <span key={k} className="rounded border border-green-200 bg-green-50 px-1.5 py-0.5 text-xs text-green-700">{k}</span>
                    ))}
                    {tailorData.keyword_gaps.map(k => (
                      <span key={k} className="rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-xs text-red-700 line-through decoration-red-400">{k}</span>
                    ))}
                  </div>
                </div>
              </div>

              {/* LaTeX output */}
              <div className="flex min-h-0 flex-1 flex-col gap-2">
                <div className="flex shrink-0 items-center justify-between">
                  <span className="text-sm font-medium">Tailored LaTeX</span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleCopy} className="flex items-center gap-1.5">
                      <CopyIcon className="size-3.5" /> Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleDownload}
                      disabled={!pdfUrl}
                      className="flex items-center gap-1.5"
                    >
                      <DownloadIcon className="size-3.5" />
                      {phase === 'compiling' ? 'Compiling…' : `Download akshitha_${companyName.toLowerCase().replace(/\s+/g, '_')}.pdf`}
                    </Button>
                  </div>
                </div>
                <textarea
                  value={tailorData.latex}
                  onChange={(e) => setTailorData({ ...tailorData, latex: e.target.value })}
                  className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-xs focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
                />
              </div>
            </>
          )}

          {/* Idle placeholder */}
          {phase === 'idle' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border">
              <SparklesIcon className="size-8 text-muted-foreground/30" />
              <p className="text-sm font-medium text-muted-foreground">Enter company name + JD → Score → Tailor → Download</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5">Step 1</span>
                <span>Original ATS score + best matching project</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5">Step 2</span>
                <span>Tailored resume → PDF as akshitha_company.pdf</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
