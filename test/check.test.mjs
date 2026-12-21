import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, extractFromBash, extractFromMcp } from '../skills/simple-english/scripts/check.mjs';

test('blocks filler words', () => {
  const r = check('The service now seamlessly retries a failed call.', { type: 'text' });
  assert.equal(r.pass, false);
  assert.match(r.errors[0], /seamlessly/);
});

test('ignores filler words inside code and quotes', () => {
  const r = check('Rename `leverageCache` to `useCache`. The user wrote "it is seamless".', { type: 'text' });
  assert.equal(r.pass, true, r.errors.join('\n'));
});

test('blocks a sentence over 25 words', () => {
  const long = Array.from({ length: 26 }, (_, i) => `word${i}`).join(' ') + '.';
  assert.equal(check(long).pass, false);
});

test('commit: subject must be a command with no full stop', () => {
  assert.equal(check('Fixed the crash.', { type: 'commit' }).pass, false);
  assert.equal(check('Adds a cache', { type: 'commit' }).pass, false);
  assert.equal(check('Fix crash on empty list', { type: 'commit' }).pass, true);
  assert.equal(check('fix(api): return 404 for unknown customer', { type: 'commit' }).pass, true);
});

test('commit: blank line after the subject', () => {
  const r = check('Fix crash on empty list\nThe parser read index 0.', { type: 'commit' });
  assert.ok(r.errors.some((e) => /blank line/.test(e)));
});

test('blocks emoji in headings', () => {
  assert.equal(check('## ✨ Key changes\nThe cache is on.', { type: 'mr' }).pass, false);
});

test('finds lost facts with --original', () => {
  const r = check('The cache is faster now.', { original: 'The cache cuts p95 from 900 ms to 120 ms. See PROJ-311.' });
  assert.ok(r.errors.some((e) => /PROJ-311/.test(e)));
  assert.ok(r.errors.some((e) => /900/.test(e)));
});

test('hook: reads a heredoc commit message', () => {
  const cmd = 'git add -A && git commit -m "$(cat <<\'EOF\'\nFix "login" crash\n\nBody line.\nEOF\n)"';
  const items = extractFromBash(cmd, '/tmp');
  assert.equal(items.length, 1);
  assert.equal(items[0].type, 'commit');
  assert.equal(items[0].text, 'Fix "login" crash\n\nBody line.');
});

test('hook: reads -m, -am and repeated -m', () => {
  assert.equal(extractFromBash('git commit -am "Fix it"')[0].text, 'Fix it');
  assert.equal(extractFromBash('git commit -m "Fix it" -m "Body"')[0].text, 'Fix it\n\nBody');
});

test('hook: skips commands with no text to check', () => {
  assert.equal(extractFromBash('git push && npm test').length, 0);
  assert.equal(extractFromBash('git commit --amend --no-edit').length, 0);
  assert.equal(extractFromBash('git commit --fixup HEAD~1').length, 0);
});

test('hook: reads glab and gh commands', () => {
  const g = extractFromBash('glab mr create -t "Cache lookups" -d "Why: 40 queries."');
  assert.equal(g[0].type, 'mr');
  const p = extractFromBash('gh pr comment 12 --body "Nit: rename x."');
  assert.equal(p[0].type, 'review');
});

test('hook: reads Jira tool input, including ADF', () => {
  const items = extractFromMcp('mcp__Atlassian__createJiraIssue', {
    issueTypeName: 'Bug',
    summary: 'Export is empty',
    description: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Steps follow.' }] }] },
  });
  assert.equal(items[0].type, 'bug');
  assert.match(items[0].text, /Steps follow/);
  assert.equal(extractFromMcp('mcp__Atlassian__getJiraIssue', {}).length, 0);
});

test('the before/after examples behave as expected', () => {
  const before = 'This MR introduces a comprehensive refactor of the caching layer, leveraging Redis to significantly enhance performance.';
  const after = 'The cache cuts the p95 response time from 900 ms to 120 ms.';
  assert.equal(check(before, { type: 'mr' }).pass, false);
  assert.equal(check(after, { type: 'mr' }).pass, true);
});
