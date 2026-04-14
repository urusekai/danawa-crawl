const fs = require('fs/promises');
const path = require('path');

async function readResultsFile(filePath) {
  try {
    const text = await fs.readFile(filePath, 'utf8');

    if (!text.trim()) {
      return [];
    }

    const data = JSON.parse(text);

    if (!Array.isArray(data)) {
      return [];
    }

    return data;
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    if (error instanceof SyntaxError) {
      console.warn(`[file] invalid json in ${filePath}, start fresh`);
      return [];
    }

    throw error;
  }
}

async function writeCategoryResult(filePath, entry) {
  const current = await readResultsFile(filePath);
  const index = current.findIndex((item) => {
    return String(item?.categoryId) === String(entry.categoryId);
  });

  const next = [...current];

  if (index === -1) {
    next.push(entry);
  } else {
    next[index] = entry;
  }

  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(next, null, 2), 'utf8');

  return next;
}

module.exports = {
  readResultsFile,
  writeCategoryResult,
};
