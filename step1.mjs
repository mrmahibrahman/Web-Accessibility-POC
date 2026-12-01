import { chromium } from "playwright";
import { nvda } from "@guidepup/guidepup";
import { createInterface } from "node:readline/promises";


// Locate forum.html in the same folder as this script.
const forumUrl = new URL("./forum.html", import.meta.url);

let browser;
let terminal;
let nvdaStarted = false;

try {
  console.log("Starting NVDA...");
  await nvda.start();
  nvdaStarted = true;
  console.log("NVDA started.");

  // headless: false makes the browser window visible.
  browser = await chromium.launch({ headless: false });

  const page = await browser.newPage();
  await page.goto(forumUrl.href);
  await page.bringToFront();

  console.log("Forum opened.");

  // Read thread t1's score before we perform any action.
  const beforeScore = await page.locator("#score-t1").innerText();
  console.log("Score before interaction:", beforeScore);

  // Give initial page announcements time to settle.
  await new Promise(resolve => setTimeout(resolve, 3000));

  // Start a fresh speech log before the interaction.
  await nvda.clearSpokenPhraseLog();

  // Capture NVDA output while Playwright performs the interaction.
  const captured = await nvda.capture(async () => {
    await page.locator("#upvote-t1").click();
    console.log("Clicked Upvote for thread t1.");

    // Read the updated score immediately after the click.
    const afterScore = await page.locator("#score-t1").innerText();
    console.log("Score after interaction:", afterScore);

    // Keep the capture window open for the delayed announcement.
    await new Promise(resolve => setTimeout(resolve, 3000));

    return afterScore
  }, { capture: true });

  console.log("Captured NVDA output:");
  console.dir(captured, { depth: null });

  const speech = await nvda.spokenPhraseLog();
  console.log("NVDA speech log:");
  console.log(speech);


  // Keep the browser open until you finish checking it.
  terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  await terminal.question(
    "When finished, return to this terminal and press Enter to close.\n"
  );
} catch (error) {
  console.error("Step 1 failed:", error);
  process.exitCode = 1;
} finally {
  terminal?.close();

  // Try to stop NVDA even if closing the browser fails.
  try {
    if (browser) {
      await browser.close();
    }
  } finally {
    if (nvdaStarted) {
      await nvda.stop();
      console.log("NVDA stopped.");
    }
  }
}