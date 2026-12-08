// App-wide constants. Bump APP_VERSION together with VERSION in sw.js (tests/unit/sw.test.mjs checks they match).
export const APP_VERSION = "0.2.0";

// Feedback server on the Mac, reachable over Tailscale only (scripts/up.sh: tailscale serve --https=8444).
export const FEEDBACK_REMOTE = "https://javids-macbook-air.tail549976.ts.net:8444";

// Where the plan is loaded from (relative to index.html). serve.py and the Pages workflow put plan/plan.json here.
export const PLAN_URL = "plan.json";

// Same origin when served by scripts/serve.py (localhost or the tailnet URL); the Mac's tailnet URL from GitHub Pages.
export function feedbackBase(loc) {
  return /(^|\.)github\.io$/i.test(loc.hostname) ? FEEDBACK_REMOTE : loc.origin;
}
