import assert from 'node:assert/strict';
import { API_ENDPOINTS } from '../types/api.ts';
import {
  buildSafeHighlightSegments,
  detectMissingDecisions,
  detectVagueTerms,
  findVerbatimOffset,
} from '../utils/textAnalysis.ts';
import {
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
  formatChecklistAsText,
  formatQuestionsAsText,
} from '../utils/exportFormat.ts';
import {
  buildDemoBakeryFindings,
  DEMO_BAKERY_REQUEST,
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_CONFIRMED_CHECKLIST,
  DEMO_ORIGINAL_BRIEF_FIELDS,
} from '../data/demoFixtures.ts';

function runPart2Tests() {
  // 1. Vague-term detection & genuine offsets
  const vagueSample =
    'We need a modern, simple, clean, fast site ASAP — soon, user-friendly, professional, nice, intuitive, and scalable.';
  const vagueFindings = detectVagueTerms(vagueSample);
  assert.equal(vagueFindings.length, 11);
  for (const item of vagueFindings) {
    assert.equal(vagueSample.slice(item.start, item.end), item.matchedText);
    assert.equal(item.status, 'unclear');
    assert.ok(item.reason.length > 5);
    assert.ok(item.clarificationQuestion.length > 10);
  }

  // 2. Missing-decision detection per project type
  assert.equal(detectMissingDecisions('Need a site.', 'Website').length, 8);
  assert.equal(detectMissingDecisions('Need an app.', 'Mobile App').length, 6);
  assert.equal(
    detectMissingDecisions('Need branding.', 'Design / Branding').length,
    6
  );
  assert.equal(detectMissingDecisions('Need copy.', 'Content').length, 6);

  // 3. Verbatim offset check never invents offsets
  assert.equal(findVerbatimOffset('Hello world', 'missing quote'), undefined);
  const foundOffset = findVerbatimOffset('Hello world', 'world');
  assert.deepEqual(foundOffset, { start: 6, end: 11, quote: 'world' });

  // 4. Demo fixture quotes resolve to genuine verbatim offsets inside source text
  const demoFindings = buildDemoBakeryFindings();
  for (const finding of demoFindings) {
    if (finding.evidenceQuote) {
      assert.ok(
        finding.evidenceOffset,
        `Expected genuine offset for ${finding.id}`
      );
      assert.equal(
        DEMO_BAKERY_REQUEST.text.slice(
          finding.evidenceOffset!.start,
          finding.evidenceOffset!.end
        ),
        finding.evidenceQuote
      );
    }
  }

  // 5. Safe highlight segmentation preserves full source text losslessly
  const segments = buildSafeHighlightSegments('Alpha beta gamma delta', [
    { id: '1', start: 6, end: 10, kind: 'evidence', active: true },
    { id: '2', start: 8, end: 16, kind: 'vague', active: false }, // overlaps; should be skipped
    { id: '3', start: 17, end: 22, kind: 'vague', active: false },
    { id: 'bad', start: -1, end: 999, kind: 'evidence', active: false }, // invalid; ignored
  ]);
  assert.equal(segments.map((s) => s.text).join(''), 'Alpha beta gamma delta');
  assert.equal(segments.filter((s) => s.highlight).length, 2);

  // 6. Export formatters keep unresolved blanks as "To be confirmed"
  const md = formatBriefAsMarkdown(
    'Test Brief',
    { ...DEMO_ORIGINAL_BRIEF_FIELDS, constraints: '   ' },
    DEMO_CONFIRMED_CHECKLIST
  );
  assert.ok(md.includes('To be confirmed'));
  assert.ok(md.includes('## Confirmed Deliverables Checklist'));

  const txt = formatBriefAsPlainText(
    'Test Brief',
    DEMO_ORIGINAL_BRIEF_FIELDS,
    DEMO_CONFIRMED_CHECKLIST
  );
  assert.ok(txt.includes('CONSTRAINTS'));
  assert.ok(formatChecklistAsText(DEMO_CONFIRMED_CHECKLIST).includes('- [ ]'));
  assert.ok(formatQuestionsAsText(DEMO_CLARIFICATION_QUESTIONS).includes('1. [High]'));

  // 7. All 7 backend endpoint contracts declared
  const paths = Object.values(API_ENDPOINTS).map((e) => `${e.method} ${e.path}`);
  assert.deepEqual(paths, [
    'GET /health',
    'POST /analyze',
    'POST /analyze/stream',
    'POST /clarify/evaluate',
    'POST /scope/compare',
    'POST /export/pdf',
    'POST /export/change-request/pdf',
  ]);

  console.log('All BriefReady Part 2 analysis & export tests passed (7/7).');
}

runPart2Tests();
