const path = require('path');

const CONFIG = Object.freeze({
  outputPath: path.resolve(process.cwd(), 'output/danawa-shopping-results.json'),
  headless: false,
  detailDelayMs: 500,
  navigationTimeoutMs: 5000,
});

module.exports = {
  CONFIG,
};
