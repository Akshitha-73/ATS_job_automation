import { NextRequest, NextResponse } from 'next/server'
import { tailorResume } from '@/lib/claude'
import { extractTextFromPdf } from '@/lib/pdf-extract'
import OpenAI from 'openai'

const MODEL = 'meta/llama-3.3-70b-instruct'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const jd = (form.get('jd') as string | null)?.trim()
  const latexInput = (form.get('latex') as string | null)?.trim()
  const portfolio = (form.get('portfolio') as string | null)?.trim() ?? ''
  const pdfFile = form.get('pdf') as File | null

  if (!jd) return NextResponse.json({ error: 'Job description is required' }, { status: 400 })

  try {
    if (latexInput) {
      // Model returns the complete tailored LaTeX — no patching needed
      const result = await tailorResume({ latex: latexInput, jd, portfolio })
      return NextResponse.json({
        latex: result.latex,
        original_ats_score: result.original_ats_score,
        ats_score: result.ats_score,
        ats_reasoning: result.ats_reasoning,
        keyword_gaps: result.keyword_gaps,
        keyword_matches: result.keyword_matches,
      })
    }

    if (pdfFile) {
      const buffer = Buffer.from(await pdfFile.arrayBuffer())
      const resumeText = await extractTextFromPdf(buffer)
      const result = await generateLatexFromResumeText({ resumeText, jd, portfolio })
      return NextResponse.json(result)
    }

    return NextResponse.json({ error: 'Provide either latex or pdf' }, { status: 400 })
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e)
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

async function generateLatexFromResumeText(params: { resumeText: string; jd: string; portfolio: string }) {
  const client = new OpenAI({
    baseURL: 'https://integrate.api.nvidia.com/v1',
    apiKey: process.env.NVIDIA_API_KEY ?? '',
  })
  const { resumeText, jd, portfolio } = params

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    top_p: 0.7,
    max_tokens: 8192,
    messages: [
      {
        role: 'user',
        content: `You are an expert resume writer. Generate a complete, professional LaTeX resume from the provided resume content, tailored to the job description. Output valid JSON only, no markdown fences.

<job_description>
${jd}
</job_description>

<resume_content>
${resumeText.slice(0, 6000)}
</resume_content>

${portfolio ? `<portfolio_projects>\n${portfolio}\n</portfolio_projects>` : ''}

Return JSON with this exact shape:
{
  "latex": "<complete valid LaTeX source>",
  "original_ats_score": 40,
  "ats_score": 85,
  "ats_reasoning": "One sentence explanation of the after score",
  "keyword_gaps": ["missing keyword 1", "missing keyword 2"],
  "keyword_matches": ["matched keyword 1", "matched keyword 2"]
}`,
      },
    ],
  })

  const text = completion.choices[0]?.message?.content ?? ''
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Model returned no valid JSON')

  return JSON.parse(match[0]) as {
    latex: string
    original_ats_score: number
    ats_score: number
    ats_reasoning: string
    keyword_gaps: string[]
    keyword_matches: string[]
  }
}
