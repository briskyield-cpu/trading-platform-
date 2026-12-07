const fs = require('fs');
const path = require('path');

const API_DIR = path.join(process.cwd(), 'app', 'api');
const patched = [];
const skipped = [];
const failed = [];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name === 'route.js') {
      patchFile(full);
    }
  }
}

function patchFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');

    if (!content.includes("import db from '@/lib/db'")) {
      skipped.push(filePath);
      return;
    }

    content = content.replace(
      "import db from '@/lib/db';",
      "import getDb from '@/lib/db';"
    );

    // Add const db = getDb(); as first line inside each exported handler
    content = content.replace(
      /(export async function (GET|POST|PUT|DELETE|PATCH)\([^)]*\)\s*\{\s*\n(\s*)try\s*\{\s*\n)/g,
      (match, fnStart, method, indent) => {
        return `${fnStart}${indent}  const db = getDb();\n`;
      }
    );

    fs.writeFileSync(filePath, content);
    patched.push(filePath);
  } catch (err) {
    failed.push({ file: filePath, error: err.message });
  }
}

walk(API_DIR);

console.log('=== PATCHED ===');
patched.forEach((f) => console.log('  ' + path.relative(process.cwd(), f)));
console.log('\n=== SKIPPED (no db import) ===');
skipped.forEach((f) => console.log('  ' + path.relative(process.cwd(), f)));
if (failed.length > 0) {
  console.log('\n=== FAILED ===');
  failed.forEach((f) => console.log('  ' + f.file + ' -> ' + f.error));
}
console.log(`\nTotal: ${patched.length} patched, ${skipped.length} skipped, ${failed.length} failed`);