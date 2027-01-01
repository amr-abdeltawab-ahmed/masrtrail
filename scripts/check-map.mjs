// Opens the exported site's map view in a real browser. Needs a running server and playwright-core:
//   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/check-map.mjs [url]
// Set CHROMIUM to the browser binary if playwright-core has none of its own.
import { createRequire } from "node:module";

const path = process.env.PLAYWRIGHT_CORE;
if (!path) {
  console.error("Set PLAYWRIGHT_CORE to a playwright-core directory.");
  process.exit(2);
}
const { chromium } = createRequire(import.meta.url)(path);
const url = new URL("/explore?view=map", process.argv[2] ?? "http://localhost:8095").href;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage();
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));
  // The map aborts tiles it no longer needs, which is not a fault
  page.on("requestfailed", (request) => {
    if (request.failure()?.errorText !== "net::ERR_ABORTED")
      errors.push(`request failed: ${request.url()}`);
  });
  const start = Date.now();
  await page.goto(url);
  await page.waitForSelector("[data-map][data-idle]", { timeout: 25_000 });
  if (await page.locator("[data-map-problem]").count()) errors.push("the map reports a problem");
  console.log(`map idle after ${((Date.now() - start) / 1000).toFixed(1)} s`);
} catch (error) {
  errors.push(error.message);
} finally {
  await browser.close();
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("no console errors");
