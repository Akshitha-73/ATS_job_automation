import type { LatexEdit } from "./claude";

/**
 * Applies Claude's JSON patch edits to a LaTeX source string.
 * Each edit is surgical — the original template structure is preserved.
 */
export function applyLatexEdits(latex: string, edits: LatexEdit[]): string {
  let result = latex;
  for (const edit of edits) {
    result = applyEdit(result, edit);
  }
  return result;
}

function applyEdit(latex: string, edit: LatexEdit): string {
  switch (edit.action) {
    case "replace":
      return applySectionReplace(latex, edit.section, edit.new_text);
    case "rephrase":
      return applyBulletRephrase(latex, edit.section, edit.index, edit.new_text);
    case "reorder":
      return applySkillReorder(latex, edit.section, edit.move_to_top);
    case "insert":
      return applyInsert(latex, edit.section, edit.new_text);
    default:
      return latex;
  }
}

function applySectionReplace(latex: string, section: string, newText: string): string {
  // Matches a \resumeSummary{...} or similar single-argument command
  const sectionKey = section.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `(\\\\resume${capitalise(sectionKey)}\\{)[^}]*(\\})`,
    "i"
  );
  if (pattern.test(latex)) {
    return latex.replace(pattern, `$1${escapeTex(newText)}$2`);
  }
  // Fallback: look for a comment marker like % SECTION:summary
  const markerPattern = new RegExp(
    `(%\\s*SECTION:${sectionKey}[^\\n]*\\n)([^%]*)`,
    "i"
  );
  return latex.replace(markerPattern, `$1${newText}\n`);
}

function applyBulletRephrase(
  latex: string,
  section: string,
  index: number,
  newText: string
): string {
  // Find \\item entries in the target section and replace the nth one
  const lines = latex.split("\n");
  let inSection = false;
  let itemCount = 0;
  let replaced = false;

  const sectionName = section.split("[")[0]; // e.g. "experience"

  const result = lines.map((line) => {
    if (!inSection && line.toLowerCase().includes(sectionName.toLowerCase())) {
      inSection = true;
    }
    if (inSection && /\\item/.test(line)) {
      if (itemCount === index && !replaced) {
        replaced = true;
        return line.replace(/\\item\s+.*/, `\\item ${newText}`);
      }
      itemCount++;
    }
    return line;
  });

  return result.join("\n");
}

function applySkillReorder(
  latex: string,
  section: string,
  moveToTop: string[]
): string {
  // Find the skills section and reorder so moveToTop items appear first
  const lines = latex.split("\n");
  const sectionIdx = lines.findIndex((l) =>
    l.toLowerCase().includes(section.toLowerCase())
  );
  if (sectionIdx === -1) return latex;

  // Pull lines that contain any of the skills to move to top
  const priorityLines: string[] = [];
  const otherLines: string[] = [];
  let inSection = false;
  let depth = 0;

  lines.forEach((line, i) => {
    if (i === sectionIdx) { inSection = true; }
    if (!inSection) return;
    if (line.includes("{")) depth += (line.match(/\{/g) || []).length;
    if (line.includes("}")) depth -= (line.match(/\}/g) || []).length;

    const isSkillLine =
      inSection &&
      moveToTop.some((skill) => line.toLowerCase().includes(skill.toLowerCase()));

    if (isSkillLine) priorityLines.push(line);
    else otherLines.push(line);

    if (inSection && depth < 0) inSection = false;
  });

  return [...priorityLines, ...otherLines].join("\n");
}

function applyInsert(latex: string, section: string, newText: string): string {
  const sectionIdx = latex.toLowerCase().indexOf(section.toLowerCase());
  if (sectionIdx === -1) return latex;
  const insertAt = latex.indexOf("\n", sectionIdx) + 1;
  return latex.slice(0, insertAt) + newText + "\n" + latex.slice(insertAt);
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function escapeTex(s: string): string {
  return s.replace(/\\/g, "\\textbackslash{}").replace(/[&%$#_{}~^]/g, (c) => `\\${c}`);
}
