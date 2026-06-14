import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { latex, companyName } = await req.json() as { latex: string; companyName?: string }
  if (!latex) return NextResponse.json({ error: 'latex is required' }, { status: 400 })

  const safeName = (companyName ?? 'company')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
  const filename = `akshitha_${safeName}.pdf`

  // Collapse multi-line \href{url}{%\n  text} → \href{url}{text}
  // The online compiler chokes on {%\n followed by indented text
  const sanitized = latex.replace(/\{%\s*\n\s*([^}]+?)\s*\}/g, '{$1}')

  try {
    const form = new FormData()
    form.append('file[]', new Blob([sanitized], { type: 'application/x-tex' }), 'main.tex')
    form.append('compiler', 'pdflatex')

    const res = await fetch('https://latex.ytotech.com/builds/sync', {
      method: 'POST',
      body: form,
    })

    if (!res.ok) {
      const msg = await res.text().catch(() => `HTTP ${res.status}`)
      return NextResponse.json({ error: `LaTeX compile error: ${msg}` }, { status: 500 })
    }

    const pdf = Buffer.from(await res.arrayBuffer())
    return new NextResponse(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: `Compile failed: ${msg}` }, { status: 500 })
  }
}
