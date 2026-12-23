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

test('skips text that is not in English', () => {
  const arabic = 'تم إصلاح الخطأ في صفحة الفواتير وسوف يظهر التاريخ الصحيح لكل العملاء بداية من الغد إن شاء الله بدون أي مشاكل أخرى في النظام عند فتح الملف';
  const r = check(arabic, { type: 'message' });
  assert.equal(r.pass, true);
  assert.match(r.skipped, /not in English/);
  assert.equal(check('The fix is live. Customers now see the right date.', { type: 'message' }).skipped, undefined);
});

test('doc: warns on a long document with no headings', () => {
  const para = Array.from({ length: 30 }, () => 'The page lists each step that the team runs.').join(' ');
  const r = check(para, { type: 'doc' });
  assert.equal(r.pass, true, r.errors.join('\n'));
  assert.ok(r.warnings.some((w) => /no headings/.test(w)));
});

test('hook: reads issues, releases, tags and API calls', () => {
  const i = extractFromBash('glab issue create -t "Export is empty" -d "Steps follow."');
  assert.equal(i[0].type, 'text');
  assert.match(i[0].text, /Export is empty\n\nSteps follow\./);
  assert.equal(extractFromBash('glab issue note 7 -m "Nit: rename x."')[0].type, 'review');
  const r = extractFromBash('gh release create v1.2.0 --title "v1.2.0" --notes "Fixed: the PDF date."');
  assert.equal(r[0].type, 'changelog');
  assert.match(r[0].text, /Fixed: the PDF date\./);
  assert.equal(extractFromBash('glab release create v1.2.0 -N "Fixed: the PDF date."')[0].type, 'changelog');
  assert.equal(extractFromBash('git tag -a v1.2.0 -m "Fix the PDF date"')[0].text, 'Fix the PDF date');
  const a = extractFromBash("gh api repos/o/r/pulls -f title='Cache lookups' -f head=x -f base=main -f body='Why: 40 queries.'");
  assert.equal(a[0].type, 'mr');
  assert.equal(a[0].text, 'Cache lookups\n\nWhy: 40 queries.');
  assert.equal(extractFromBash("gh api repos/o/r/issues/3/comments -f body='Nit: rename x.'")[0].type, 'review');
});

test('hook: skips API reads and commands with no text', () => {
  assert.equal(extractFromBash('gh api repos/o/r/pulls').length, 0);
  assert.equal(extractFromBash("gh api -X GET search/issues -f q='seamless in:title'").length, 0);
  assert.equal(extractFromBash('git tag v1.2.0 && git push --tags').length, 0);
  assert.equal(extractFromBash('gh release list').length, 0);
});

test('hook: reads any MCP tool that writes text for people', () => {
  const slack = extractFromMcp('mcp__Slack__slack_send_message', { channel_id: 'C1', message: 'The fix is live.' });
  assert.equal(slack[0].type, 'message');
  assert.equal(slack[0].text, 'The fix is live.');
  const mail = extractFromMcp('mcp__gmail__create_draft', { to: 'sam@example.com', subject: 'Invoice dates', body: 'We fixed the date.' });
  assert.equal(mail[0].type, 'message');
  assert.equal(mail[0].text, 'Invoice dates\n\nWe fixed the date.');
  const page = extractFromMcp('mcp__Atlassian__createConfluenceContent', { title: 'How to rebuild a PDF', body: 'Run the script.' });
  assert.equal(page[0].type, 'doc');
  const pr = extractFromMcp('mcp__github__create_pull_request', { title: 'Cache lookups', body: 'Why: 40 queries.', head: 'x', base: 'main' });
  assert.equal(pr[0].type, 'mr');
  assert.equal(extractFromMcp('mcp__github__create_pull_request_review', { body: 'Nit: rename x.' })[0].type, 'review');
  assert.equal(extractFromMcp('mcp__github__add_issue_comment', { body: 'Nit: rename x.' })[0].type, 'review');
  assert.equal(extractFromMcp('mcp__linear__create_issue', { title: 'Export is empty', description: 'Steps follow.' })[0].type, 'text');
  assert.equal(extractFromMcp('mcp__linear__create_issue', { title: 'Export is empty', type: 'Bug' })[0].type, 'bug');
  assert.equal(extractFromMcp('mcp__Slack__slack_add_list_comment', { text: 'Done on Monday.' })[0].type, 'review');
  assert.equal(extractFromMcp('mcp__Slack__slack_create_canvas', { title: 'Runbook', content: '# Steps' })[0].type, 'doc');
  const nested = extractFromMcp('mcp__notion__notion-create-pages', { pages: [{ properties: { title: 'Runbook' }, content: 'Run the script.' }] });
  assert.equal(nested[0].text, 'Runbook\n\nRun the script.');
});

test('hook: skips MCP tools that read, or that write no text for people', () => {
  const none = (tool, input) => assert.equal(extractFromMcp(tool, input).length, 0, tool);
  none('mcp__Figma__get_comments', { text: 'seamless' });
  none('mcp__Slack__slack_search_public', { query: 'seamless', text: 'seamless' });
  none('mcp__Slack__slack_read_list_comments', { text: 'seamless' });
  none('mcp__Slack__slack_add_reaction', { name: 'thumbsup' });
  none('mcp__memory__memory_write', { path: '/a.md', content: 'A seamless note.' });
  none('mcp__github__create_or_update_file', { path: 'a.js', content: 'const seamless = 1;', message: 'Add a.js' });
  none('mcp__github__create_branch', { name: 'seamless' });
  none('mcp__Sentry__update_issue', { status: 'resolved' });
  none('mcp__claude-artifacts__publish_version', { content: '<p>seamless</p>' });
});

test('the gate blocks hard English in a chat message and passes simple English', () => {
  const [bad] = extractFromMcp('mcp__Slack__slack_send_message', { message: 'Just wanted to share that the fix is seamless.' });
  assert.equal(check(bad.text, { type: bad.type }).pass, false);
  const [good] = extractFromMcp('mcp__Slack__slack_send_message', { message: 'The fix is live. New PDFs show the right date.' });
  assert.equal(check(good.text, { type: good.type }).pass, true);
});

test('reads the bullets of chat tools as list items', () => {
  const item = 'The amounts and the invoice numbers on the PDF are correct.';
  const msg = ['What to tell customers:', `• ${item}`, `• ${item}`, `• ${item}`].join('\n');
  const r = check(msg, { type: 'message' });
  assert.equal(r.pass, true, r.errors.join('\n'));
  assert.equal(r.stats.longestSentence, 11);
});

test('splits sentences that end or start inside bold text', () => {
  const r = check('*Send the Acme Freight copies first.* They asked on 2 March. **Then** send the rest.', { type: 'message' });
  assert.equal(r.stats.sentences, 3);
  assert.equal(r.stats.longestSentence, 6);
});

test('comment: reads a code comment without its marks', () => {
  const py = '# Retry a failed call 3 times.\n# Wait 1 s, then 2 s, then 4 s.';
  const r = check(py, { type: 'comment' });
  assert.equal(r.pass, true, r.errors.join('\n'));
  assert.equal(r.stats.sentences, 2); // the "#" lines are not headings
  const doc = ['/**', ' * Return the issue date in the customer time zone.', ' *',
    ' * @param {Date} createdAt The time the invoice was created.',
    ' * @returns {string} The date as YYYY-MM-DD.', ' */'].join('\n');
  const d = check(doc, { type: 'comment' });
  assert.equal(d.pass, true, d.errors.join('\n'));
  assert.equal(d.stats.sentences, 3);
});

test('comment: blocks filler and skips tool directives', () => {
  const bad = check('// This function leverages a robust cache.', { type: 'comment' });
  assert.equal(bad.pass, false);
  assert.match(bad.errors[0], /leverages/);
  const directives = '// eslint-disable-next-line no-console\n# noqa: E501\n// @ts-ignore\n// Log the retry count.';
  const r = check(directives, { type: 'comment' });
  assert.equal(r.pass, true, r.errors.join('\n'));
  assert.equal(r.stats.words, 4);
});
