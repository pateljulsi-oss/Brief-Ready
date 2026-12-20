import assert from 'node:assert/strict';
import { REQUEST_MAX_CHARS, REQUEST_MIN_CHARS } from '../types/index.ts';
import {
  countWords,
  deriveSessionTitle,
  validateClientRequest,
} from '../utils/validation.ts';
import { formatCharacterLimit, truncateExcerpt } from '../utils/format.ts';

function runTests() {
  // 1. Empty input should fail validation
  const emptyResult = validateClientRequest('   \n  ');
  assert.equal(emptyResult.valid, false);
  assert.equal(emptyResult.wordCount, 0);
  assert.ok(emptyResult.error);

  // 2. Too-short input should fail validation
  const shortResult = validateClientRequest('a'.repeat(REQUEST_MIN_CHARS - 5));
  assert.equal(shortResult.valid, false);
  assert.ok(shortResult.error?.includes(String(REQUEST_MIN_CHARS)));

  // 3. Symbols-only input should fail validation
  const symbolResult = validateClientRequest('!@#$%^&*()_+-={}[]|:;<>,.?/~`!@#$%^&*()');
  assert.equal(symbolResult.valid, false);

  // 4. Valid request should pass with accurate counts
  const validText =
    'We need a responsive website with Home, About, Menu, and Contact pages before autumn.';
  const validResult = validateClientRequest(validText);
  assert.equal(validResult.valid, true);
  assert.equal(validResult.error, null);
  assert.equal(validResult.warning, null);
  assert.equal(validResult.wordCount, 14);
  assert.equal(validResult.characterCount, validText.length);

  // 5. Near-limit request should pass with warning
  const nearLimitText = `${'project '.repeat(2300)}scope details`;
  const nearLimitResult = validateClientRequest(nearLimitText);
  assert.equal(nearLimitResult.valid, true);
  assert.ok(nearLimitResult.warning);

  // 6. Over-limit request should fail
  const overLimitText = 'a'.repeat(REQUEST_MAX_CHARS + 12);
  const overLimitResult = validateClientRequest(overLimitText);
  assert.equal(overLimitResult.valid, false);
  assert.ok(overLimitResult.error?.includes('12'));

  // 7. Helper utilities
  assert.equal(countWords('  one   two\nthree '), 3);
  assert.equal(
    deriveSessionTitle('Subject: Bakery website redesign\nMore details here', 'Website'),
    'Bakery website redesign'
  );
  assert.equal(formatCharacterLimit(1250, 20000), '1,250 / 20,000');
  assert.equal(truncateExcerpt('Hello   world', 50), 'Hello world');

  console.log('All BriefReady frontend validation tests passed (7/7).');
}

runTests();
