import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:8000";
const CHROME_PATH =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const SCREENSHOT_DIR = path.resolve("../docs/screenshots");
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function main() {
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ["--disable-gpu"],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`[${page.url()}] ${msg.text()}`);
    });
    page.on("pageerror", (err) => {
      pageErrors.push(`[${page.url()}] ${err.message}`);
    });

    // 1. Home page
    await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await page.waitForSelector("h1");
    const homeTitle = await page.textContent("h1");
    assert(homeTitle.includes("Explainable Artificial Intelligence"), "Home H1 mismatch");
    const bodyText = await page.textContent("body");
    assert(bodyText.includes("ARM BreastCare AI"), "Missing ARM BreastCare AI branding");
    assert(bodyText.includes("API Online"), "API Online badge not visible");
    assert(bodyText.includes("569"), "Missing 569 dataset samples stat");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "01_home_desktop.png"), fullPage: false });
    results.push("PASS: Home page verified + screenshot");

    // 2. Research Classification
    await page.goto(`${BASE_URL}/classify`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Load Malignant Sample/i }).click();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: /Run Research Classification/i }).click();
    await page.waitForSelector("text=Predicted benchmark class:", { timeout: 15000 });
    const predText = await page.textContent("body");
    assert(predText.includes("Predicted benchmark class: Malignant"), "Expected Malignant classification");
    await page.getByRole("button", { name: /Compare All 6 Models/i }).click();
    await page.waitForSelector("text=All 6 Models on Current Sample", { timeout: 15000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "02_classification_result.png"), fullPage: true });
    results.push("PASS: Research Classification + 6-model comparison verified + screenshot");

    // 3. Model Comparison
    await page.goto(`${BASE_URL}/models`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Extra Trees Classifier", { timeout: 10000 });
    const modelsText = await page.textContent("body");
    assert(modelsText.includes("PyTorch MLP (Deep Learning)"), "Missing PyTorch MLP in comparison");
    assert(modelsText.includes("98.25%"), "Missing 98.25% Extra Trees held-out accuracy");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "03_model_comparison.png"), fullPage: true });
    results.push("PASS: Model Comparison verified + screenshot");

    // 4. Explainable AI
    await page.goto(`${BASE_URL}/explain`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Local Feature Contributions", { timeout: 10000 });
    await page.getByRole("button", { name: /Explain Malignant Sample/i }).click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "04_explainable_ai.png"), fullPage: true });
    results.push("PASS: Explainable AI verified + screenshot");

    // 5. Dataset Explorer
    await page.goto(`${BASE_URL}/dataset`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Interactive Dataset Explorer", { timeout: 10000 });
    await page.waitForSelector("text=2D PCA", { timeout: 10000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "05_dataset_explorer.png"), fullPage: true });
    results.push("PASS: Dataset Explorer verified + screenshot");

    // 6. Model Training
    await page.goto(`${BASE_URL}/training`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=BreastCancerMLP", { timeout: 10000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "06_model_training.png"), fullPage: true });
    results.push("PASS: Model Training transparency page verified + screenshot");

    // 7. Batch CSV Classification
    const tplResp = await fetch(`${BASE_URL}/api/batch-template`);
    const tplCsv = await tplResp.text();
    await page.goto(`${BASE_URL}/batch`, { waitUntil: "networkidle" });
    await page.setInputFiles("#batch-csv-input", {
      name: "wdbc_sample_batch.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(tplCsv, "utf-8"),
    });
    await page.waitForSelector("text=WDBC Columns Detected", { timeout: 5000 });
    await page.getByRole("button", { name: /Execute Batch Classification/i }).click();
    await page.waitForSelector("text=Batch Research Results", { timeout: 15000 });
    const batchText = await page.textContent("body");
    assert(batchText.includes("Export Safe CSV"), "Missing Export Safe CSV button");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "07_batch_classification.png"), fullPage: true });
    results.push("PASS: Batch CSV workflow verified + screenshot");

    // 8. Research History
    await page.goto(`${BASE_URL}/history`, { waitUntil: "networkidle" });
    await page.waitForSelector("text=Research History", { timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "08_research_history.png"), fullPage: false });
    results.push("PASS: Research History verified + screenshot");

    // 9. Remaining pages + Dark Mode
    for (const route of ["/awareness", "/architecture", "/about", "/settings", "/auth"]) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
      await page.waitForSelector("h1", { timeout: 10000 });
    }
    results.push("PASS: Awareness, Architecture, About, Settings & Auth rendered cleanly");

    // Dark Mode verification
    await page.goto(`${BASE_URL}/models`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Switch to dark mode/i }).click();
    await page.waitForTimeout(300);
    const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    assert(isDark, "Dark class not applied to html element");
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "09_dark_mode_models.png"), fullPage: false });
    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    results.push("PASS: Dark mode verified + screenshot");

    // 10. Responsive checks across 320px, 360px, 390px, 768px, 1024px, 1440px
    const viewports = [320, 360, 390, 768, 1024, 1440];
    const checkRoutes = ["/", "/classify", "/models", "/batch", "/dataset"];
    for (const width of viewports) {
      await page.setViewportSize({ width, height: 844 });
      for (const route of checkRoutes) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
        await page.waitForTimeout(250);
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        assert(
          overflow.scrollWidth <= overflow.innerWidth + 1,
          `Horizontal overflow on ${route} at ${width}px: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
        );
      }
      if (width === 390) {
        await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
        await page.getByRole("button", { name: /Open navigation menu/i }).click();
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, "10_mobile_390px_drawer.png"), fullPage: false });
        await page.getByRole("button", { name: /Close navigation menu/i }).click();
      }
    }
    results.push("PASS: Responsive check (320, 360, 390, 768, 1024, 1440px) with zero horizontal overflow + mobile screenshot");

    assert(consoleErrors.length === 0, `Console errors detected: ${consoleErrors.join(" | ")}`);
    assert(pageErrors.length === 0, `Page errors detected: ${pageErrors.join(" | ")}`);
    results.push("PASS: Zero console errors & zero uncaught page errors");

    console.log(results.join("\n"));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
