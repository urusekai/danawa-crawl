const { chromium } = require('playwright');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function stripQueryString(url) {
  const value = String(url || '').trim();
  if (!value) {
    return '';
  }

  const questionIndex = value.indexOf('?');
  return questionIndex === -1 ? value : value.slice(0, questionIndex);
}

async function gotoWithRetry(page, url, options = {}, retries = 2, retryDelayMs = 1000) {
  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await page.goto(url, options);
    } catch (error) {
      lastError = error;

      if (attempt === retries) {
        throw lastError;
      }

      await delay(retryDelayMs);
    }
  }
}

async function collectProductDetails(page, url, detailDelayMs) {
  await gotoWithRetry(page, url, { waitUntil: 'domcontentloaded' });
  await delay(detailDelayMs);

  return page.evaluate(() => {
    const detailImages = Array.from(document.querySelectorAll('.detail_export img'))
      .map((image) => {
        return (
          image.getAttribute('src') ||
          image.getAttribute('data-original') ||
          image.getAttribute('data-src') ||
          image.currentSrc ||
          ''
        );
      })
      .filter(Boolean)
      .map((imageUrl) => {
        try {
          return new URL(imageUrl, location.href).href;
        } catch {
          return imageUrl;
        }
      });

    const rawVariants = Array.from(document.querySelectorAll('.list__variant-selector li'));

    const priceOptions = rawVariants
      .map((variantNode) => {
        const specNode = variantNode.querySelector('.text__spec');
        const optionName = specNode
          ? Array.from(specNode.childNodes)
              .filter((node) => node.nodeType === Node.TEXT_NODE)
              .map((node) => node.textContent || '')
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim()
          : '';
        const rawPrice =
          variantNode.querySelector('.sell-price .text__num')?.textContent?.trim() || '';
        const priceMatch = rawPrice.match(/[\d,]+/);
        const price = priceMatch ? priceMatch[0] : '';
        if (!optionName || !price) {
          return null;
        }

        return {
          optionName,
          price,
        };
      })
      .filter(Boolean);

    const rawSinglePrice =
      document.querySelector('.sell-price .text__num')?.textContent?.trim() || '';
    const singlePriceMatch = rawSinglePrice.match(/[\d,]+/);
    const singlePrice = singlePriceMatch ? singlePriceMatch[0] : '';
    const rawBaseImage =
      document.querySelector('#baseImage')?.getAttribute('src') ||
      document.querySelector('#baseImage')?.getAttribute('data-src') ||
      document.querySelector('#baseImage')?.currentSrc ||
      '';
    let baseImage = '';

    if (rawBaseImage) {
      try {
        baseImage = new URL(rawBaseImage, location.href).href;
      } catch {
        baseImage = rawBaseImage;
      }
    }

    return {
      detailImages: [...new Set(detailImages)],
      priceOptions,
      singlePrice,
      baseImage,
    };
  });
}

function buildListUrl(sourceType, categoryId, query) {
  if (sourceType === 'search') {
    return `https://search.danawa.com/dsearch.php?query=${encodeURIComponent(query)}`;
  }

  return `https://prod.danawa.com/list/?cate=${categoryId}`;
}

async function crawlCategory({
  sourceType = 'category',
  categoryId,
  query = '',
  headless = true,
  detailDelayMs = 500,
  navigationTimeoutMs = 30000,
  limit,
  log = console.log,
}) {
  const browser = await chromium.launch({ headless });

  try {
    const page = await browser.newPage();
    const normalizedCategoryId = String(categoryId || '').trim();
    const normalizedQuery = String(query || '').trim();
    const mode = sourceType === 'search' ? 'search' : 'category';

    if (mode === 'category' && !normalizedCategoryId) {
      throw new Error('카테고리 번호가 비어 있습니다.');
    }

    if (mode === 'search' && !normalizedQuery) {
      throw new Error('검색어가 비어 있습니다.');
    }

    const listUrl = buildListUrl(mode, normalizedCategoryId, normalizedQuery);

    page.setDefaultTimeout(navigationTimeoutMs);

    log(`[list] open ${mode} ${mode === 'search' ? normalizedQuery : normalizedCategoryId}`);
    await gotoWithRetry(
      page,
      listUrl,
      { waitUntil: 'domcontentloaded' }
    );
    await page.waitForSelector('#productListArea .main_prodlist .prod_item');
    log('[list] collect products');

    const entry = await page.$$eval(
      '#productListArea .main_prodlist .prod_item',
      (nodes, options) => {
        const title = document.querySelector('h1')?.textContent?.trim() || '';
        const categoryName = title.split(' : ')[0].trim();
        const products = nodes.map((node) => {
          const rankText =
            node.querySelector('.prod_name .pop_rank')?.textContent?.trim() || '';
        const rank = Number(rankText.replace(/\D/g, '')) || null;
        const url = node.querySelector('.prod_name > a')?.href || '';
        const name = node.querySelector('.prod_name > a')?.textContent?.trim() || '';

          return { rank, image: '', url, name, price: '', priceOptions: [] };
        });

        return {
          categoryName: options.categoryName || categoryName,
          categoryId: options.categoryId,
          sourceType: options.sourceType,
          products:
            typeof options.limit === 'number' ? products.slice(0, options.limit) : products,
        };
      },
      {
        sourceType: mode,
        categoryId:
          mode === 'search'
            ? `search:${encodeURIComponent(normalizedQuery)}`
            : normalizedCategoryId,
        categoryName: mode === 'search' ? normalizedQuery : '',
        limit: typeof limit === 'number' ? limit : null,
      }
    );

    if (mode === 'search') {
      entry.categoryName = normalizedQuery;
    }

    log(`[list] category="${entry.categoryName}" products=${entry.products.length}`);

    for (const [index, product] of entry.products.entries()) {
      const label = product.rank ?? index + 1;
      log(`[detail] ${label}/${entry.products.length} ${product.name}`);

      const productDetails = await collectProductDetails(
        page,
        product.url,
        detailDelayMs
      ).catch(() => ({ detailImages: [], priceOptions: [], singlePrice: '', baseImage: '' }));

      product.detailImages = productDetails.detailImages;
      product.priceOptions = productDetails.priceOptions;
      product.price = product.priceOptions[0]?.price || productDetails.singlePrice || '';
      product.image = stripQueryString(productDetails.baseImage);

      log(`[detail] done rank=${product.rank ?? index + 1} images=${product.detailImages.length}`);
    }

    await page.close();

    return entry;
  } finally {
    await browser.close();
  }
}

module.exports = {
  crawlCategory,
};
