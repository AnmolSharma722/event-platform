process.env.NODE_ENV = 'test';

import { test } from 'node:test';
import assert from 'node:assert/strict';

const { toCsv } = await import('../src/utils/csv.js');
const { slugify } = await import('../src/utils/slug.js');

test('CSV escapes quotes and neutralises formulas but keeps phone numbers', () => {
  assert.equal(toCsv([['a "b"', '=SUM(A1)', '+91 98765 43210']]), '"a ""b""","\'=SUM(A1)","+91 98765 43210"');
});

test('slugify makes readable URLs', () => {
  assert.equal(slugify('TechFest 2027!'), 'techfest-2027');
  assert.equal(slugify('  Café & Code  '), 'cafe-code');
  assert.equal(slugify('!!!'), 'event');
});
