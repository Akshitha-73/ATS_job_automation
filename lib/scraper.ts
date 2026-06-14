import { chromium } from "playwright";

export async function scrapeUrl(url: string): Promise<string> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    // Wait for JS-rendered content (LinkedIn, Workday, etc.)
    await page.waitForTimeout(2000);
    const text = await page.evaluate(() => document.body.innerText);
    return text.trim();
  } finally {
    await browser.close();
  }
}

export async function scrapePortfolio(url: string): Promise<string> {
  if (url.includes("github.com")) {
    return scrapeGitHub(url);
  }
  return scrapeUrl(url);
}

async function scrapeGitHub(profileUrl: string): Promise<string> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const parts: string[] = [];

  try {
    // Profile overview
    await page.goto(profileUrl, { waitUntil: "networkidle" });
    parts.push(await page.evaluate(() => document.body.innerText));

    // Pinned repos
    const repoLinks = await page.$$eval(
      "a[href*='/'] .repo",
      (els) => els.map((el) => el.closest("a")?.href).filter(Boolean) as string[]
    );

    for (const repoUrl of repoLinks.slice(0, 6)) {
      await page.goto(repoUrl, { waitUntil: "networkidle" });
      parts.push(await page.evaluate(() => document.body.innerText));
    }
  } finally {
    await browser.close();
  }

  return parts.join("\n\n---\n\n");
}

export function extractEmailFromText(text: string): string | null {
  const match = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : null;
}
