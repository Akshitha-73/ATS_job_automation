import { NextRequest, NextResponse } from 'next/server'
import { tailorResume } from '@/lib/claude'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const jd = (form.get('jd') as string | null)?.trim()
  const latex = (form.get('latex') as string | null)?.trim()
  const relevantProjectDetails = (form.get('relevantProjectDetails') as string | null)?.trim() ?? ''
  const originalAtsScore = Number(form.get('originalAtsScore') ?? 50)

  if (!jd || !latex) {
    return NextResponse.json({ error: 'jd and latex are required' }, { status: 400 })
  }

  try {
    const result = await tailorResume({
      latex,
      jd,
      portfolio: relevantProjectDetails,
      originalAtsScore,
    })
    return NextResponse.json(result)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
