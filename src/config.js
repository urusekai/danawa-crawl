const path = require("path");

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const CONFIG = Object.freeze({
  outputPath: path.resolve(
    process.cwd(),
    "output/danawa-shopping-results.json",
  ),
  headless: false,
  detailDelayMs: toPositiveInt(process.env.DETAIL_DELAY_MS, 500),
  navigationTimeoutMs: toPositiveInt(process.env.NAVIGATION_TIMEOUT_MS, 5000),
});

module.exports = {
  CONFIG,
};
