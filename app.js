#!/usr/bin/env node

const readline = require('node:readline/promises');
const { stdin, stdout } = require('node:process');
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
    const input = (await askQuestion(
      rl,
      '카테고리 번호(숫자) 또는 검색어(문자)를 입력하세요'
    )).trim();

    if (!input) {
      throw new Error('입력값이 비어 있습니다.');
    }

    return {
      input,
    };
  } finally {
    rl.close();
  }
}

async function readInputFromStdin() {
  if (stdin.isTTY) {
    return '';
  }

  stdin.setEncoding('utf8');

  const chunks = [];

  for await (const chunk of stdin) {
    chunks.push(chunk);
  }

  return chunks.join('').trim();
}

async function resolveInput() {
  const fromArgv = process.argv[2]?.trim() || '';

  if (fromArgv) {
    return fromArgv;
  }

  const fromStdin = await readInputFromStdin();

  if (!stdin.isTTY && !fromStdin) {
    throw new Error('비대화형 입력에서 값을 찾을 수 없습니다. 인자 또는 stdin으로 전달하세요.');
  }

  if (fromStdin) {
    return fromStdin;
  }

  const { input } = await askInputs();
  return input;
}

function resolveSource(input) {
  const value = String(input || '').trim();

  if (!value) {
    throw new Error('입력값이 비어 있습니다.');
  }

  if (/^\d+$/.test(value)) {
    return {
      sourceType: 'category',
      categoryId: value,
      query: '',
    };
  }

  return {
    sourceType: 'search',
    categoryId: '',
    query: value,
  };
}

async function run() {
  const config = CONFIG;
  const input = await resolveInput();
  const source = resolveSource(input);

  const entry = await crawlCategory({
    sourceType: source.sourceType,
    categoryId: source.categoryId,
    query: source.query,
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
