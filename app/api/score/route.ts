import { NextRequest, NextResponse } from 'next/server'
import { scoreResume } from '@/lib/claude'
import { getPortfolioText } from '@/lib/portfolio'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const jd = (form.get('jd') as string | null)?.trim()
  const latex = (form.get('latex') as string | null)?.trim()

  if (!jd || !latex) {
    return NextResponse.json({ error: 'jd and latex are required' }, { status: 400 })
  }

  try {
    const portfolio = await getPortfolioText()
    const result = await scoreResume({ latex, jd, portfolio })
    return NextResponse.json(result)
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
