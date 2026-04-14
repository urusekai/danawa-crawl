#!/usr/bin/env node

const readline = require('readline/promises');
const { stdin, stdout } = require('process');
const { CONFIG } = require('./src/config');
const { crawlCategory } = require('./src/crawler');
const { writeCategoryResult } = require('./src/store');

const CRAWL_LIMIT = 30;

async function askQuestion(rl, question, fallbackValue) {
  const suffix = fallbackValue ? ` [기본값: ${fallbackValue}]` : '';
  const answer = await rl.question(`${question}${suffix}: `);
  const value = answer.trim();
  return value || fallbackValue || '';
}

async function askInputs() {
  const rl = readline.createInterface({
    input: stdin,
    output: stdout,
  });

  try {
    const categoryId = (await askQuestion(
      rl,
      '크롤링할 카테고리의 번호를 입력하세요'
    )).trim();

    if (!categoryId) {
      throw new Error('카테고리 번호가 비어 있습니다.');
    }

    return {
      categoryId,
    };
  } finally {
    rl.close();
  }
}

async function run() {
  const config = CONFIG;
  const { categoryId } = await askInputs();

  const entry = await crawlCategory({
    categoryId,
    headless: config.headless,
    detailDelayMs: config.detailDelayMs,
    navigationTimeoutMs: config.navigationTimeoutMs,
    limit: CRAWL_LIMIT,
  });

  await writeCategoryResult(config.outputPath, entry);

  console.log(`[file] write ${config.outputPath}`);
  console.log(config.outputPath);
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
