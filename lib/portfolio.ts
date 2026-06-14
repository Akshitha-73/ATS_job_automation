import mammoth from 'mammoth'
import path from 'path'

let cached: string | null = null

export async function getPortfolioText(): Promise<string> {
  if (cached !== null) return cached
  try {
    const filePath = path.join(process.cwd(), 'akshitha_project_portfolio.docx')
    const result = await mammoth.extractRawText({ path: filePath })
    cached = result.value
  } catch {
    cached = ''
  }
  return cached
}
