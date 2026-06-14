import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { latex } = await req.json() as { latex: string }
  if (!latex) return NextResponse.json({ error: 'latex is required' }, { status: 400 })

  try {
    const form = new FormData()
    form.append('file[]', new Blob([latex], { type: 'application/x-tex' }), 'main.tex')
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
        'Content-Disposition': 'attachment; filename="tailored-resume.pdf"',
      },
    })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: `Compile failed: ${msg}` }, { status: 500 })
  }
}
