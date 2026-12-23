'use strict';

// Shopee label cells sometimes wrap onto a second line. The generator stored
// that second line as its own row with an item name starting "& ...". Merge
// those rows back into their parent item before shipping fee-data.js.

const fs = require('node:fs');
const path = require('node:path');

const file = path.join(process.cwd(), 'public', 'fee-data.js');
const source = fs.readFileSync(file, 'utf8');
const match = source.match(/const FEE_ITEMS = (\[[\s\S]*?\]);/);

if (!match) throw new Error('FEE_ITEMS array not found in fee-data.js');

const items = new Function('return ' + match[1])();
const rateFields = ['st', 'ml', 'goxr', 'goxk', 'goxdcr', 'goxdck'];
const nameKey = (item) => [item.c, item.s, item.i].join('|');
const existingNames = new Set(items.map(nameKey));

const kept = [];
let merged = 0;

for (const item of items) {
  if (!/^&\s/.test(item.i)) {
    kept.push(item);
    continue;
  }

  const prev = kept[kept.length - 1];
  if (!prev) throw new Error(`Orphan continuation: ${nameKey(item)}`);
  if (prev.c !== item.c || prev.s !== item.s) {
    throw new Error(`Continuation group mismatch: ${nameKey(prev)} + ${nameKey(item)}`);
  }
  if (rateFields.some((field) => prev[field] !== item[field])) {
    throw new Error(`Continuation rate mismatch: ${nameKey(prev)} + ${nameKey(item)}`);
  }

  const joined = prev.i + ' ' + item.i;
  const joinedKey = [prev.c, prev.s, joined].join('|');

  existingNames.delete(nameKey(item));
  if (existingNames.has(joinedKey)) {
    throw new Error(`Merged name collides with existing row: ${joinedKey}`);
  }
  existingNames.add(joinedKey);

  prev.i = joined;
  merged++;
}

if (kept.some((item) => /^&\s/.test(item.i))) {
  throw new Error('Unmerged continuation row remains');
}

const quote = (value) => JSON.stringify(value);
const serialize = (item) =>
  '{c:' + quote(item.c) +
  ',s:' + quote(item.s) +
  ',i:' + quote(item.i) +
  ',st:' + item.st +
  ',ml:' + item.ml +
  ',goxr:' + item.goxr +
  ',goxk:' + item.goxk +
  ',goxdcr:' + item.goxdcr +
  ',goxdck:' + item.goxdck +
  '},';

const header = source.slice(0, source.indexOf('const FEE_ITEMS'));
const output = header + 'const FEE_ITEMS = [\n' + kept.map(serialize).join('\n') + '\n];\n';

fs.writeFileSync(file, output);
console.log(`Normalized fee-data.js: merged=${merged} rows=${kept.length}`);
