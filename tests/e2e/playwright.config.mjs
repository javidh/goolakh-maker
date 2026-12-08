// Browser tests (D-006): WebKit with the iPhone 13 profile (390x844) and iPhone 8 (375x667), plus Chromium for the
// service-worker offline tests. The app is served by scripts/serve.py on a test port with the
// fixture plan, the clip fixture (tests/fixtures/anim: goblet-squat has a clip, plank has none) and a temp inbox. Run: cd tests/e2e && npx playwright test
import { defineConfig, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = Number(process.env.GK_E2E_PORT || 8779);
const INBOX = process.env.GK_INBOX || mkdtempSync(join(tmpdir(), "gk-inbox-"));
process.env.GK_INBOX = INBOX;

export default defineConfig({
  testDir: "specs",
  outputDir: "test-results",
  timeout: 30000,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  webServer: {
    command: `python3 ../../scripts/serve.py ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    env: { GK_QUIET: "1", GK_INBOX: INBOX, GK_PLAN: "../../contract/fixtures/plan.min.json", GK_ANIM: "../fixtures/anim", GK_WHISPER_URL: "http://127.0.0.1:9/inference" },
  },
  projects: [
    // Service workers blocked in the iPhone projects: requests a worker answers bypass page.route(), which the clip
    // and offline tests need. The worker itself is tested in chromium-sw (and in tests/unit/sw.test.mjs).
    { name: "iphone-webkit", use: { ...devices["iPhone 13"], serviceWorkers: "block" }, testIgnore: /offline-sw/ },
    { name: "iphone8-webkit", use: { ...devices["iPhone 8"], serviceWorkers: "block" }, testMatch: /layout/ }, // 375x667, the compact viewport in ui/README.md
    { name: "chromium-sw", use: { ...devices["Pixel 7"] }, testMatch: /offline-sw/ },
  ],
});
