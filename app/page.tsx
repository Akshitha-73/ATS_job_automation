'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { SparklesIcon, UploadIcon, DownloadIcon, CopyIcon, FileTextIcon, XIcon, TrendingUpIcon } from 'lucide-react'
import { DEFAULT_RESUME_LATEX } from '@/lib/resume'

type InputMode = 'latex' | 'pdf'
type Status = 'idle' | 'tailoring' | 'compiling' | 'ready' | 'error'

interface TailorResult {
  latex: string
  original_ats_score: number
  ats_score: number
  ats_reasoning: string
  keyword_gaps: string[]
  keyword_matches: string[]
}

export default function Home() {
  const [jd, setJd] = useState('')
  const [portfolio, setPortfolio] = useState('')
  const [mode, setMode] = useState<InputMode>('latex')
  const [latexInput, setLatexInput] = useState(DEFAULT_RESUME_LATEX)
  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [result, setResult] = useState<TailorResult | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const canTailor =
    jd.trim().length > 0 &&
    (mode === 'latex' ? latexInput.trim().length > 0 : pdfFile !== null) &&
    status !== 'tailoring' &&
    status !== 'compiling'

  async function handleTailor() {
    setStatus('tailoring')
    setError(null)
    setResult(null)
    setPdfUrl(null)

    try {
      // Step 1: Tailor the resume
      const form = new FormData()
      form.append('jd', jd)
      form.append('portfolio', portfolio)
      if (mode === 'latex') {
        form.append('latex', latexInput)
      } else if (pdfFile) {
        form.append('pdf', pdfFile)
      }
      const res = await fetch('/api/tailor', { method: 'POST', body: form })
      if (!res.ok) throw new Error(await res.text())
      const data: TailorResult = await res.json()
      setResult(data)

      // Step 2: Auto-compile to PDF
      setStatus('compiling')
      const compileRes = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latex: data.latex }),
      })
      if (!compileRes.ok) {
        const body = await compileRes.json().catch(() => ({ error: 'Compile failed' }))
        throw new Error(body.error ?? 'Compile failed')
      }
      const blob = await compileRes.blob()
      const url = URL.createObjectURL(blob)
      setPdfUrl(url)
      setStatus('ready')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong')
      setStatus('error')
    }
  }

  function handleDownload() {
    if (!pdfUrl) return
    const a = document.createElement('a')
    a.href = pdfUrl
    a.download = 'tailored-resume.pdf'
    a.click()
  }

  async function handleCopy() {
    if (result) await navigator.clipboard.writeText(result.latex)
  }

  const scoreColor = (score: number) =>
    score >= 75 ? 'text-green-600' : score >= 50 ? 'text-amber-500' : 'text-red-500'

  const scoreBg = (score: number) =>
    score >= 75 ? 'bg-green-50 border-green-200' : score >= 50 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'

  const statusLabel: Record<Status, string> = {
    idle: 'Tailor Resume',
    tailoring: 'Tailoring…',
    compiling: 'Compiling PDF…',
    ready: 'Tailor Again',
    error: 'Retry',
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      {/* Header */}
      <header className="shrink-0 border-b border-border">
        <div className="flex h-12 items-center px-6">
          <span className="text-sm font-semibold tracking-tight">ResumeAI</span>
          {status === 'tailoring' && (
            <span className="ml-3 text-xs text-muted-foreground animate-pulse">Analyzing JD + tailoring resume…</span>
          )}
          {status === 'compiling' && (
            <span className="ml-3 text-xs text-muted-foreground animate-pulse">Compiling PDF…</span>
          )}
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div className="flex w-[420px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-border p-5">

          {/* Job Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Job Description</label>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the job description here…"
              className="h-36 resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
            />
          </div>

          {/* Portfolio */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Portfolio / Projects <span className="font-normal normal-case text-muted-foreground">(optional)</span>
            </label>
            <textarea
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
              placeholder="Paste your project descriptions, GitHub links, portfolio highlights… The AI will use this to strengthen your resume bullets."
              className="h-28 resize-none rounded-lg border border-border bg-background px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
            />
          </div>

          {/* Resume input */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Your Resume</label>
              <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted p-0.5">
                <button
                  onClick={() => setMode('latex')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    mode === 'latex' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  LaTeX
                </button>
                <button
                  onClick={() => setMode('pdf')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    mode === 'pdf' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  PDF
                </button>
              </div>
            </div>

            {mode === 'latex' ? (
              <textarea
                value={latexInput}
                onChange={(e) => setLatexInput(e.target.value)}
                className="h-52 resize-none rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-xs placeholder:text-muted-foreground focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
              />
            ) : pdfFile ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3">
                <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex-1 truncate text-sm">{pdfFile.name}</span>
                <button onClick={() => setPdfFile(null)} className="text-muted-foreground hover:text-foreground transition-colors">
                  <XIcon className="size-4" />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setIsDragging(false)
                  const f = e.dataTransfer.files[0]
                  if (f?.type === 'application/pdf') setPdfFile(f)
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors ${
                  isDragging ? 'border-foreground/40 bg-muted/60' : 'border-border hover:border-foreground/20 hover:bg-muted/30'
                }`}
              >
                <UploadIcon className="size-5 text-muted-foreground" />
                <p className="text-sm font-medium">Drop PDF here</p>
                <p className="text-xs text-muted-foreground">or click to browse</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && setPdfFile(e.target.files[0])}
                />
              </div>
            )}
          </div>

          <Button
            onClick={handleTailor}
            disabled={!canTailor}
            className="flex items-center gap-2"
          >
            <SparklesIcon className="size-4" />
            {statusLabel[status]}
          </Button>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}
        </div>

        {/* Right panel */}
        <div className="flex flex-1 flex-col gap-4 overflow-hidden p-6">
          {result ? (
            <>
              {/* Before / After ATS */}
              <div className="shrink-0 flex items-stretch gap-3">
                {/* Before */}
                <div className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border px-4 py-3 ${scoreBg(result.original_ats_score)}`}>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Before</span>
                  <span className={`text-3xl font-bold tabular-nums ${scoreColor(result.original_ats_score)}`}>
                    {result.original_ats_score}
                  </span>
                  <span className="text-[10px] text-muted-foreground">ATS Score</span>
                </div>

                {/* Arrow */}
                <div className="flex items-center">
                  <TrendingUpIcon className="size-5 text-muted-foreground" />
                </div>

                {/* After */}
                <div className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border px-4 py-3 ${scoreBg(result.ats_score)}`}>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">After</span>
                  <span className={`text-3xl font-bold tabular-nums ${scoreColor(result.ats_score)}`}>
                    {result.ats_score}
                  </span>
                  <span className="text-[10px] text-muted-foreground">ATS Score</span>
                </div>

                {/* Reasoning + Keywords */}
                <div className="flex flex-[2] flex-col justify-center gap-1.5 rounded-xl border border-border bg-card px-4 py-3">
                  <p className="text-xs text-muted-foreground">{result.ats_reasoning}</p>
                  <div className="flex flex-wrap gap-1">
                    {result.keyword_matches.map((k) => (
                      <span key={k} className="rounded border border-green-200 bg-green-50 px-1.5 py-0.5 text-xs text-green-700">{k}</span>
                    ))}
                    {result.keyword_gaps.map((k) => (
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
                      <CopyIcon className="size-3.5" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleDownload}
                      disabled={!pdfUrl}
                      className="flex items-center gap-1.5"
                    >
                      <DownloadIcon className="size-3.5" />
                      {status === 'compiling' ? 'Compiling…' : 'Download PDF'}
                    </Button>
                  </div>
                </div>
                <textarea
                  value={result.latex}
                  onChange={(e) => setResult({ ...result, latex: e.target.value })}
                  className="flex-1 resize-none rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-xs focus:border-foreground/30 focus:outline-none focus:ring-2 focus:ring-ring/30 transition-colors"
                />
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border">
              <SparklesIcon className="size-8 text-muted-foreground/30" />
              <p className="text-sm font-medium text-muted-foreground">Results will appear here</p>
              <p className="text-xs text-muted-foreground">Paste a JD → AI tailors your resume → PDF auto-compiles</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
