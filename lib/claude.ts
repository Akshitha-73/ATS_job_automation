import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY ?? "",
});

const MODEL = "meta/llama-3.3-70b-instruct";

export interface ScoreResult {
  ats_score: number;
  ats_reasoning: string;
  keyword_gaps: string[];
  keyword_matches: string[];
  relevant_project: string;
  relevant_project_details: string;
}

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

function buildTailoringResult(latex: string, meta: Record<string, unknown>): TailoringResult {
  return {
    latex,
    original_ats_score: Number(meta.original_ats_score) || 50,
    ats_score: Number(meta.ats_score) || 60,
    ats_reasoning: String(meta.ats_reasoning ?? ""),
    keyword_gaps: Array.isArray(meta.keyword_gaps) ? (meta.keyword_gaps as string[]) : [],
    keyword_matches: Array.isArray(meta.keyword_matches) ? (meta.keyword_matches as string[]) : [],
  };
}

function parseTailoringResponse(text: string): TailoringResult {
  // Strategy 1: METADATA:\n{...}\nLATEX:\n<latex>
  const latexMarker = text.match(/\nLATEX:\s*\n/);
  if (latexMarker?.index !== undefined) {
    const latex = text.slice(latexMarker.index + latexMarker[0].length).trim();
    const before = text.slice(0, latexMarker.index);
    const jr = extractFirstJson(before);
    if (jr && latex.includes("\\documentclass")) {
      try { return buildTailoringResult(latex, JSON.parse(jr.json)); } catch {}
    }
  }

  // Strategy 2: first JSON block, LaTeX follows in plain text
  const jr = extractFirstJson(text);
  if (jr) {
    try {
      const meta = JSON.parse(jr.json) as Record<string, unknown>;
      if (typeof meta.latex === "string" && meta.latex.includes("\\documentclass")) {
        return buildTailoringResult(meta.latex, meta);
      }
      const after = text.slice(jr.end);
      const latexStart = after.indexOf("\\documentclass");
      if (latexStart !== -1) {
        return buildTailoringResult(after.slice(latexStart).trim(), meta);
      }
    } catch {}
  }

  throw new Error("Model returned an unrecognisable format — try again.");
}

export async function scoreResume(params: {
  latex: string;
  jd: string;
  portfolio: string;
}): Promise<ScoreResult> {
  const { latex, jd, portfolio } = params;

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    top_p: 0.7,
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `You are a resume ATS expert. Score this resume against the job description WITHOUT making any changes.
Also identify which portfolio project is MOST relevant to this JD.

Output ONLY valid JSON, no markdown fences.

<job_description>
${jd}
</job_description>

<resume_latex>
${latex}
</resume_latex>

<portfolio_projects>
${portfolio.slice(0, 6000)}
</portfolio_projects>

Return exactly:
{
  "ats_score": 62,
  "ats_reasoning": "one sentence on why this score",
  "keyword_gaps": ["top 5 JD keywords missing from resume"],
  "keyword_matches": ["top 5 JD keywords already in resume"],
  "relevant_project": "Project name from portfolio",
  "relevant_project_details": "2-3 sentences summarising the most relevant technical details, metrics and tech stack from that project that should be woven into the resume"
}`,
      },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";
  const jr = extractFirstJson(text);
  if (!jr) throw new Error("Model returned no valid JSON");
  const parsed = JSON.parse(jr.json) as ScoreResult;
  return {
    ats_score: Number(parsed.ats_score) || 50,
    ats_reasoning: parsed.ats_reasoning ?? "",
    keyword_gaps: Array.isArray(parsed.keyword_gaps) ? parsed.keyword_gaps : [],
    keyword_matches: Array.isArray(parsed.keyword_matches) ? parsed.keyword_matches : [],
    relevant_project: parsed.relevant_project ?? "",
    relevant_project_details: parsed.relevant_project_details ?? "",
  };
}

export async function tailorResume(params: {
  latex: string;
  jd: string;
  portfolio: string;
  originalAtsScore: number;
}): Promise<TailoringResult> {
  const { latex, jd, portfolio, originalAtsScore } = params;

  const completion = await client.chat.completions.create({
    model: MODEL,
    temperature: 0.2,
    top_p: 0.7,
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are an expert resume tailoring assistant.
The original resume has an ATS score of ${originalAtsScore}/100 against this JD.
Rewrite it to improve the score by mirroring JD keywords and weaving in the relevant project details.

Your response MUST be in EXACTLY this format:

METADATA:
{"original_ats_score": ${originalAtsScore}, "ats_score": 85, "ats_reasoning": "one sentence", "keyword_gaps": ["gap1","gap2","gap3"], "keyword_matches": ["match1","match2","match3"]}

LATEX:
[The COMPLETE tailored LaTeX document — every line from \\documentclass to \\end{document}]

Rules:
- Include EVERY line of the original — do not skip or truncate
- Only change: summary text, bullet point wording, skills ordering
- Mirror JD keywords exactly in bullet points
- Weave the relevant project details into appropriate bullet points
- Do NOT change: name, contact info, company names, job titles, dates, education, LaTeX commands

<job_description>
${jd}
</job_description>

<relevant_project_to_incorporate>
${portfolio}
</relevant_project_to_incorporate>

<original_latex_resume>
${latex}
</original_latex_resume>`,
      },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";
  return parseTailoringResponse(text);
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
        content: `Draft a concise, professional cover email. Output ONLY valid JSON, no markdown fences.

Candidate: ${candidateName}
Role: ${roleName} at ${companyName}

<job_description>
${jd}
</job_description>

<portfolio_context>
${portfolio}
</portfolio_context>

Return: { "subject": "...", "body": "..." }`,
      },
    ],
  });

  const text = completion.choices[0]?.message?.content ?? "";
  const jr = extractFirstJson(text);
  if (!jr) throw new Error("Model returned no valid JSON");
  return JSON.parse(jr.json) as EmailDraft;
}
