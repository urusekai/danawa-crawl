const { chromium } = require('playwright');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function collectDetailImages(page, url, detailDelayMs) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await delay(detailDelayMs);

  return page.$$eval('.detail_export img', (images) => {
    const urls = images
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

    return [...new Set(urls)];
  });
}

async function crawlCategory({
  categoryId,
  headless = true,
  detailDelayMs = 500,
  navigationTimeoutMs = 30000,
  limit,
  log = console.log,
}) {
  const browser = await chromium.launch({ headless });

  try {
    const page = await browser.newPage();

    page.setDefaultTimeout(navigationTimeoutMs);

    log(`[list] open category ${categoryId}`);
    await page.goto(`https://prod.danawa.com/list/?cate=${categoryId}`, {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('#productListArea .main_prodlist .prod_item');
    log('[list] collect products');

    const entry = await page.$$eval(
      '#productListArea .main_prodlist .prod_item',
      (nodes, options) => {
        const title = document.querySelector('h1')?.textContent?.trim() || '';
        const categoryName = title.split(' : ')[0].trim();
        const products = nodes.map((node) => {
          const imageNode = node.querySelector('.thumb_image img');
          const src = imageNode?.getAttribute('src') || '';
          const thumbnail =
            imageNode?.getAttribute('data-original') ||
            (src.includes('noImg_160.gif') ? '' : src) ||
            imageNode?.currentSrc ||
            '';
          const image = thumbnail
            ? thumbnail
                .replace(/([?&])shrink=[^&]+&?/, '$1')
                .replace(/[?&]$/, '')
            : '';
          const rankText =
            node.querySelector('.prod_name .pop_rank')?.textContent?.trim() || '';
          const rank = Number(rankText.replace(/\D/g, '')) || null;
          const url = node.querySelector('.prod_name > a')?.href || '';
          const name = node.querySelector('.prod_name > a')?.textContent?.trim() || '';
          const price =
            node.querySelector('.prod_pricelist li:first-child > input')?.value || '';

          return { rank, image, url, name, price };
        });

        return {
          categoryName,
          categoryId: options.categoryId,
          products:
            typeof options.limit === 'number' ? products.slice(0, options.limit) : products,
        };
      },
      {
        categoryId: String(categoryId),
        limit: typeof limit === 'number' ? limit : null,
      }
    );

    log(`[list] category="${entry.categoryName}" products=${entry.products.length}`);

    for (const [index, product] of entry.products.entries()) {
      const label = product.rank ?? index + 1;
      log(`[detail] ${label}/${entry.products.length} ${product.name}`);

      product.detailImages = await collectDetailImages(
        page,
        product.url,
        detailDelayMs
      ).catch(() => []);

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
