import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY ?? "",
});

const MODEL = "meta/llama-3.3-70b-instruct";

export interface TailoringResult {
  latex: string;
  original_ats_score: number;
  ats_score: number;
  ats_reasoning: string;
  keyword_gaps: string[];
  keyword_matches: string[];
}

export interface EmailDraft {
  subject: string;
  body: string;
}

// Finds the first balanced {...} in text, ignoring braces inside strings.
function extractFirstJson(text: string): { json: string; end: number } | null {
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (esc) { esc = false; continue; }
    if (ch === "\\" && inStr) { esc = true; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (ch === "{") depth++;
    if (ch === "}") { depth--; if (depth === 0) return { json: text.slice(start, i + 1), end: i + 1 }; }
  }
  return null;
}

function buildResult(latex: string, meta: Record<string, unknown>): TailoringResult {
  return {
    latex,
    original_ats_score: Number(meta.original_ats_score) || 50,
    ats_score: Number(meta.ats_score) || 60,
    ats_reasoning: String(meta.ats_reasoning ?? ""),
    keyword_gaps: Array.isArray(meta.keyword_gaps) ? (meta.keyword_gaps as string[]) : [],
    keyword_matches: Array.isArray(meta.keyword_matches) ? (meta.keyword_matches as string[]) : [],
  };
}

function parseResponse(text: string): TailoringResult {
  // Strategy 1: METADATA: {...}\nLATEX:\n<latex>
  const latexMarker = text.match(/\nLATEX:\s*\n/);
  if (latexMarker?.index !== undefined) {
    const latex = text.slice(latexMarker.index + latexMarker[0].length).trim();
    const before = text.slice(0, latexMarker.index);
    const jr = extractFirstJson(before);
    if (jr && latex.includes("\\documentclass")) {
      try { return buildResult(latex, JSON.parse(jr.json)); } catch {}
    }
  }

  // Strategy 2: JSON block, then \documentclass appears in plain text after it
  const jr = extractFirstJson(text);
  if (jr) {
    try {
      const meta = JSON.parse(jr.json) as Record<string, unknown>;
      // 2a: latex embedded as a JSON string field
      if (typeof meta.latex === "string" && meta.latex.includes("\\documentclass")) {
        return buildResult(meta.latex, meta);
      }
      // 2b: LaTeX follows the JSON block in plain text
      const after = text.slice(jr.end);
      const latexStart = after.indexOf("\\documentclass");
      if (latexStart !== -1) {
        return buildResult(after.slice(latexStart).trim(), meta);
      }
    } catch {}
  }

  throw new Error("Model returned an unrecognisable format — try again.");
}

export async function tailorResume(params: {
  latex: string;
  jd: string;
  portfolio: string;
}): Promise<TailoringResult> {
  const { latex, jd, portfolio } = params;

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    top_p: 0.7,
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are an expert resume tailoring assistant.

Task:
1. Score the ORIGINAL resume against the job description (before changes).
2. Rewrite the resume to match the JD keywords — use the portfolio projects to strengthen bullet points.
3. Return the COMPLETE tailored LaTeX and the after score.

CRITICAL: Your response must be in EXACTLY this format — two sections:

METADATA:
{"original_ats_score": 45, "ats_score": 78, "ats_reasoning": "one sentence", "keyword_gaps": ["gap1","gap2","gap3"], "keyword_matches": ["match1","match2","match3"]}

LATEX:
[The COMPLETE tailored LaTeX document — every single line from \\documentclass to \\end{document}]

Rules for the LaTeX:
- Include EVERY line of the original — do not skip, truncate or summarise
- Only change: summary text, bullet point wording, skills ordering
- Mirror JD keywords exactly in bullet points
- Use portfolio project details to strengthen relevant bullets
- Do NOT change: name, contact info, company names, job titles, dates, education, LaTeX commands/formatting

<job_description>
${jd}
</job_description>

<original_latex_resume>
${latex}
</original_latex_resume>

${portfolio ? `<portfolio_projects>\n${portfolio}\n</portfolio_projects>` : ""}`,
      },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";
  return parseResponse(text);
}

export async function draftCoverEmail(params: {
  jd: string;
  candidateName: string;
  portfolio: string;
  roleName: string;
  companyName: string;
}): Promise<EmailDraft> {
  const { jd, candidateName, portfolio, roleName, companyName } = params;

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    top_p: 0.7,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Draft a concise, professional cover email for this job application. Output ONLY valid JSON with no markdown fences.

Candidate: ${candidateName}
Role: ${roleName} at ${companyName}

<job_description>
${jd}
</job_description>

<portfolio_context>
${portfolio}
</portfolio_context>

Return: { "subject": "...", "body": "..." }
- Subject: under 60 chars, specific to role
- Body: 3 short paragraphs, no filler phrases, references specific JD requirements`,
      },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Model returned no valid JSON");
  return JSON.parse(jsonMatch[0]) as EmailDraft;
}

export async function extractPortfolioData(rawText: string): Promise<string> {
  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    top_p: 0.7,
    max_tokens: 2048,
    messages: [
      {
        role: "user",
        content: `Extract structured professional data from this portfolio/GitHub content. Summarize projects, skills, and experience in a compact format suitable for resume tailoring context.

<raw_content>
${rawText.slice(0, 8000)}
</raw_content>

Return a concise markdown summary with sections: Skills, Projects (name, tech stack, impact), Experience.`,
      },
    ],
  });

  return completion.choices[0]?.message?.content ?? "";
}
