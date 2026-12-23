#!/usr/bin/env node
// simple-english checker. Node 18 or later. No npm packages.
//
// CLI:   node check.mjs --type <commit|mr|bug|story|review|changelog|status|message|doc|comment|text>
//                       [--original FILE] [--json] [FILE | -]
// Hook:  node check.mjs --hook      (reads a Claude Code PreToolUse event on stdin)
//
// Exit codes. CLI: 0 pass, 1 errors, 3 bad usage. Hook: 0 allow, 2 block.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORDS_FILE = path.join(HERE, '..', 'references', 'words.md');
const TYPES = ['commit', 'mr', 'bug', 'story', 'review', 'changelog', 'status', 'message', 'doc', 'comment', 'text'];
const MAX_TRIES = 3; // the first try plus 2 retries

const LIMITS = {
  sentenceMax: 25,
  sentenceAvg: 20,
  grade: 10,
  subjectMax: 72,
  subjectSoft: 50,
  bodyLine: 72,
  mrWordsNoHeadings: 250,
  latinShare: 0.5,
};

// ---------------------------------------------------------------- word lists

function loadLists(file = WORDS_FILE) {
  const lists = { fillerWords: [], fillerPhrases: [], swaps: [] };
  let md = '';
  try { md = fs.readFileSync(file, 'utf8'); } catch { return lists; }
  let section = '';
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    const h = line.match(/^##\s+(.*)$/);
    if (h) { section = h[1].toLowerCase(); continue; }
    if (section.startsWith('filler words')) {
      const m = line.match(/^[-*]\s+(.+)$/);
      if (m) lists.fillerWords.push(m[1].trim().toLowerCase());
    } else if (section.startsWith('filler phrases')) {
      const m = line.match(/^[-*]\s+(.+)$/);
      if (m) lists.fillerPhrases.push(m[1].trim().toLowerCase());
    } else if (section.startsWith('swap words')) {
      const m = line.match(/^\|([^|]+)\|([^|]+)\|$/);
      if (m && !/^-+$/.test(m[1].trim()) && m[1].trim().toLowerCase() !== 'instead of') {
        lists.swaps.push({ from: m[1].trim().toLowerCase(), to: m[2].trim() });
      }
    }
  }
  return lists;
}

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function termRegex(term) {
  const body = esc(term).replace(/'/g, "['’]").replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}_-])${body}(?![\\p{L}\\p{N}_-])`, 'giu');
}

// ---------------------------------------------------------------- prose

// A code comment: remove the comment marks and the tool directives, so the
// rest reads as prose. "// Retry 3 times." and " * @param {string} url The
// address." both lose their marks.
const DIRECTIVE = /^(?:eslint-|prettier-|istanbul |c8 |v8 |@ts-|ts-|noqa|type:\s*ignore|pylint:|pragma|noinspection|nolint|rubocop:|shellcheck |SPDX-|!)/i;
function stripComment(text) {
  return text.split('\n').map((line) => {
    const l = line
      .replace(/^\s*(?:\/\/+!?|\/\*+!?|\*+\/?|#+!?|--+|<!--+|\"\"\"|''')\s?/, '')
      .replace(/\s*(?:\*+\/|--+>|\"\"\"|''')\s*$/, '');
    if (DIRECTIVE.test(l.trim())) return '';
    return l
      .replace(/^\s*@(?:param|arg|argument|prop|property|template|typeparam)\b(?:\s+\{[^}]*\})?(?:\s+\[?[\w.$]+\]?)?\s*-?\s*/, '')
      .replace(/^\s*@\w+(?:\s+\{[^}]*\})?\s*-?\s*/, '');
  }).join('\n');
}

// Remove what the checker must not score: code, URLs, quotes, trailers.
function toProse(text, type) {
  let t = text.replace(/\r\n/g, '\n');
  if (type === 'comment') t = stripComment(t);
  t = t.replace(/^---\n[\s\S]*?\n---[ \t]*\n/, ''); // YAML front matter
  t = t.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm, '\n');
  t = t.replace(/<\/?[a-z][^>]*>/gi, '');
  t = t.replace(/`[^`\n]+`/g, 'CODE');
  t = t.replace(/\b(?:https?|ftp):\/\/[^\s)>\]]+/g, 'LINK');
  t = t.replace(/"[^"\n]{1,300}"/g, 'QUOTE').replace(/“[^”\n]{1,300}”/g, 'QUOTE');
  t = t.replace(/^[ \t]*>.*$/gm, '');
  t = t.replace(/^[ \t]*(?:Signed-off-by|Co-authored-by|Reviewed-by|Acked-by|Tested-by|Reported-by|Refs?|Fixes|Closes|Resolves|See|Change-Id|Ticket|Jira|Issue):.*$/gim, '');
  if (type === 'commit') t = t.replace(/^[A-Za-z]+(\([^)]*\))?!?:\s+/, '');
  return t;
}

// Split prose into units: headings, list items, table cells and paragraphs.
function toUnits(prose) {
  const units = [];
  let cur = null;
  const flush = () => { if (cur && cur.text.trim()) units.push(cur); cur = null; };
  for (const line of prose.split('\n')) {
    if (!line.trim()) { flush(); continue; }
    if (/^\s*\|?\s*:?-{3,}/.test(line)) { flush(); continue; }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      flush();
      for (const cell of line.trim().replace(/^\||\|$/g, '').split('|')) {
        if (cell.trim()) units.push({ text: cell.trim(), kind: 'cell' });
      }
      continue;
    }
    const h = line.match(/^\s*#{1,6}\s+(.*)$/);
    if (h) { flush(); units.push({ text: h[1], kind: 'heading' }); continue; }
    const li = line.match(/^\s*(?:[-*+•◦▪‣●○–]|\d+[.)])\s+(.*)$/); // also the bullets of chat tools
    if (li) { flush(); cur = { text: li[1], kind: 'item', raw: line }; continue; }
    if (cur) cur.text += ' ' + line.trim();
    else cur = { text: line.trim(), kind: 'para' };
  }
  flush();
  return units;
}

const ABBR = /\b(e\.g|i\.e|etc|vs|approx|Mr|Ms|Dr|No|Fig|cf)\./g;
function toSentences(units) {
  const out = [];
  for (const u of units) {
    if (u.kind === 'heading') continue;
    const protectedText = u.text.replace(ABBR, (m) => m.replace(/\./g, '\u0000'));
    // A sentence can end inside bold or quotes ("first.* They") and start inside them.
    for (const s of protectedText.split(/(?<=[.!?][*_"'”’)\]]{0,3})\s+(?=["'“(\[*_]{0,3}[\p{Lu}\p{N}])/u)) {
      const clean = s.replace(/\u0000/g, '.').trim();
      if (wordsOf(clean).length) out.push(clean);
    }
  }
  return out;
}

const WORD_RE = /[\p{L}\p{N}](?:[\p{L}\p{N}'’_.,\/-]*[\p{L}\p{N}])?/gu;
const wordsOf = (s) => s.match(WORD_RE) || [];

function ari(sentences) {
  const words = sentences.flatMap(wordsOf);
  if (!words.length || !sentences.length) return 0;
  const chars = words.join('').replace(/[^\p{L}\p{N}]/gu, '').length;
  return 4.71 * (chars / words.length) + 0.5 * (words.length / sentences.length) - 21.43;
}

const short = (s, n = 7) => {
  const w = s.split(/\s+/);
  return w.length > n ? w.slice(0, n).join(' ') + ' …' : s;
};

// The word lists and the limits are for English. Text that is mostly in
// another script, such as Arabic, is skipped and never blocked.
function latinShare(prose) {
  const letters = prose.replace(/\b(?:CODE|LINK|QUOTE)\b/g, '').match(/\p{L}/gu) || [];
  if (letters.length < 20) return 1;
  return letters.filter((c) => /\p{Script=Latin}/u.test(c)).length / letters.length;
}

// ---------------------------------------------------------------- commit subject

const VERBS = new Set(('add adjust allow avoid bump cache change clean clear convert create delete deprecate '
  + 'disable document downgrade drop enable enhance ensure extract fix handle hide implement improve '
  + 'introduce load make merge move optimize prevent read refactor reduce remove rename replace '
  + 'restore return revert rewrite run set show simplify skip sort split stop support test tidy '
  + 'update upgrade use validate write').split(' '));
const NOT_COMMANDS = new Set(['this', 'these', 'the', 'a', 'an', 'various', 'some', 'minor', 'small', 'misc']);
const ED_OK = new Set(['embed', 'shed', 'need', 'feed', 'seed', 'speed', 'bleed', 'proceed', 'exceed', 'succeed', 'shred']);
const ING_OK = new Set(['bring', 'string', 'ring', 'sing']);

function subjectIsCommand(subject) {
  const s = subject.replace(/^[A-Za-z]+(\([^)]*\))?!?:\s*/, '').replace(/^\[[^\]]*\]\s*/, '');
  const first = (s.match(/^[\p{L}']+/u) || [''])[0].toLowerCase();
  if (!first) return { ok: true };
  if (NOT_COMMANDS.has(first)) return { ok: false, word: first };
  if (first.endsWith('ed') && !ED_OK.has(first) && first.length > 3) return { ok: false, word: first };
  if (first.endsWith('ing') && !ING_OK.has(first) && first.length > 4) return { ok: false, word: first };
  if (first.endsWith('s')) {
    const stems = [first.slice(0, -1), first.slice(0, -2), first.replace(/ies$/, 'y')];
    if (stems.some((x) => VERBS.has(x))) return { ok: false, word: first };
  }
  return { ok: true };
}

// ---------------------------------------------------------------- facts

function factsOf(text) {
  const facts = new Set();
  const add = (re, g = 0) => { for (const m of text.matchAll(re)) facts.add(m[g]); };
  add(/`([^`\n]+)`/g, 1);
  add(/\b(?:https?|ftp):\/\/[^\s)>\]`]+/g);
  add(/\b[A-Z][A-Z0-9]+-\d+\b/g);
  add(/![0-9]+\b|#[0-9]+\b/g);
  add(/\b[0-9a-f]{7,40}\b/g);
  add(/\bv?\d+(?:[.,:]\d+)+\b/g);
  add(/\b\d+(?:\s?(?:ms|s|KB|MB|GB|TB|%|px))?\b/g);
  add(/(?:[\w.-]+\/)+[\w.-]+\.\w+/g);
  return [...facts].filter((f) => f.length > 0);
}

// ---------------------------------------------------------------- the check

export function check(rawText, opts = {}) {
  const type = opts.type || 'text';
  const lists = opts.lists || loadLists();
  const errors = [];
  const warnings = [];
  let text = rawText.replace(/\r\n/g, '\n');

  if (type === 'commit') {
    text = text.split(/^# -+ >8 -+$/m)[0];
    text = text.split('\n').filter((l) => !/^#( |$)/.test(l)).join('\n').replace(/^\n+|\s+$/g, '');
  }

  const prose = toProse(text, type);
  if (latinShare(prose) < LIMITS.latinShare) {
    return {
      pass: true,
      skipped: 'The text is not in English, so the checker did not read it.',
      errors: [],
      warnings: [],
      stats: { words: wordsOf(prose).length, sentences: 0, avgSentence: 0, longestSentence: 0, grade: 0 },
    };
  }
  const units = toUnits(prose);
  const sentences = toSentences(units);
  const lower = prose;

  // Filler: errors.
  const seen = new Set();
  for (const term of [...lists.fillerPhrases, ...lists.fillerWords]) {
    if (seen.has(term)) continue;
    const m = lower.match(termRegex(term));
    if (m) {
      seen.add(term);
      errors.push(`"${m[0]}" is on the filler list. Delete it, or replace it with a fact.`);
    }
  }

  // Sentence length: errors.
  sentences.forEach((s, i) => {
    const n = wordsOf(s).length;
    if (n > LIMITS.sentenceMax) {
      errors.push(`Sentence ${i + 1} ("${short(s)}") has ${n} words. The limit is ${LIMITS.sentenceMax}. Split it.`);
    }
  });

  // Emoji in headings: errors.
  const EMOJI = /\p{Extended_Pictographic}/u;
  const firstLine = text.split('\n')[0] || '';
  for (const u of units.filter((x) => x.kind === 'heading')) {
    if (EMOJI.test(u.text)) errors.push(`The heading "${u.text}" has an emoji. Remove it.`);
  }
  if ((type === 'mr' || type === 'commit') && EMOJI.test(firstLine) && !/^\s*#/.test(firstLine)) {
    errors.push('The title has an emoji. Remove it.');
  }

  // Commit shape: errors.
  if (type === 'commit') {
    const lines = text.split('\n');
    const subject = lines[0] || '';
    if (subject.length > LIMITS.subjectMax) {
      errors.push(`The commit subject has ${subject.length} characters. The limit is ${LIMITS.subjectMax}.`);
    } else if (subject.length > LIMITS.subjectSoft) {
      warnings.push(`The commit subject has ${subject.length} characters. Aim for ${LIMITS.subjectSoft} or fewer.`);
    }
    if (/\.\s*$/.test(subject)) errors.push('The commit subject ends with a full stop. Remove it.');
    const cmd = subjectIsCommand(subject);
    if (!cmd.ok) {
      errors.push(`The commit subject starts with "${cmd.word}". Write it as a command, such as "Fix", not "Fixed" or "This fixes".`);
    }
    if (lines.length > 1 && lines[1].trim() !== '') {
      errors.push('Put a blank line after the commit subject.');
    }
    lines.slice(2).forEach((l, i) => {
      if (l.length > LIMITS.bodyLine && !/https?:\/\/|`/.test(l) && !/^\s{4}/.test(l)) {
        warnings.push(`Body line ${i + 3} has ${l.length} characters. Wrap it at ${LIMITS.bodyLine}.`);
      }
    });
  }

  // Lost facts: errors.
  if (opts.original) {
    for (const f of factsOf(opts.original)) {
      if (!text.includes(f)) errors.push(`The original has "${f}". The rewrite lost it.`);
    }
  }

  // Swap words: warnings.
  const swapSeen = new Set();
  for (const { from, to } of lists.swaps) {
    if (seen.has(from) || swapSeen.has(from)) continue;
    const m = lower.match(termRegex(from));
    if (m) { swapSeen.add(from); warnings.push(`"${m[0]}": write "${to}".`); }
  }

  // Average length and reading grade: warnings.
  const totalWords = sentences.reduce((a, s) => a + wordsOf(s).length, 0);
  const avg = sentences.length ? totalWords / sentences.length : 0;
  if (avg > LIMITS.sentenceAvg) {
    warnings.push(`Sentences have ${avg.toFixed(1)} words on average. Aim for ${LIMITS.sentenceAvg} or fewer.`);
  }
  const grade = ari(sentences);
  if (sentences.length >= 2 && grade > LIMITS.grade) {
    warnings.push(`The reading grade is ${grade.toFixed(1)}. Aim for ${LIMITS.grade} or lower. Use shorter words and sentences.`);
  }

  // Long dashes: warning.
  const dashes = (prose.match(/—|\s–\s/g) || []).length;
  if (dashes > 1) warnings.push(`The text has ${dashes} long dashes. Use a comma, a full stop or brackets.`);

  // Passive voice: warning.
  const PASSIVE = /\b(?:is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?(?!(?:open|even|often|seven|token|hidden)\b)(\w+(?:ed|en)|made|done|built|set|sent|run|shown|known|given|taken|seen|written|found|kept|left|held|told)\b/gi;
  const passive = sentences.filter((s) => PASSIVE.test(s) && !(PASSIVE.lastIndex = 0));
  PASSIVE.lastIndex = 0;
  if (passive.length) {
    warnings.push(`${passive.length} sentence(s) may be passive, such as "${short(passive[0])}". Say who does what, unless the actor does not matter.`);
  }

  // Bold label on every bullet: warning.
  const items = units.filter((u) => u.kind === 'item');
  if (items.length >= 3 && items.every((u) => /^\*\*[^*]+\*\*/.test(u.text))) {
    warnings.push('Every bullet starts with a bold label. Remove the labels.');
  }

  // Long MR or document with no headings: warning.
  if (type === 'mr' || type === 'doc') {
    const n = wordsOf(prose).length;
    if (n > LIMITS.mrWordsNoHeadings && !units.some((u) => u.kind === 'heading')) {
      warnings.push(`The ${type === 'mr' ? 'description' : 'document'} has ${n} words and no headings. Add headings, or cut it.`);
    }
  }

  return {
    pass: errors.length === 0,
    errors,
    warnings,
    stats: {
      words: wordsOf(prose).length,
      sentences: sentences.length,
      avgSentence: Number(avg.toFixed(1)),
      longestSentence: Math.max(0, ...sentences.map((s) => wordsOf(s).length)),
      grade: Number(grade.toFixed(1)),
    },
  };
}

export function report(result, { header = true } = {}) {
  const out = [];
  if (result.skipped) return `Skipped: ${result.skipped}`;
  if (!result.pass) {
    if (header) out.push('Blocked: the English is too hard. Rewrite the text and try again.');
    for (const e of result.errors) out.push(`- ${e}`);
  } else if (header) {
    out.push('Pass: no errors.');
  }
  if (result.warnings.length) {
    out.push('Warnings (fix them if you can):');
    for (const w of result.warnings) out.push(`- ${w}`);
  }
  const s = result.stats;
  out.push(`Stats: ${s.words} words, ${s.sentences} sentences, ${s.avgSentence} words on average, longest ${s.longestSentence}, reading grade ${s.grade}.`);
  return out.join('\n');
}

// ---------------------------------------------------------------- shell parsing

// Turn heredocs into placeholders, so the tokenizer never sees their bodies.
function liftHeredocs(cmd) {
  const docs = [];
  let c = cmd.replace(
    /\$\(\s*cat\s+<<-?\s*(['"]?)(\w+)\1[ \t]*\n([\s\S]*?)\n[ \t]*\2[ \t]*\n?\s*\)/g,
    (_, q, tag, body) => { docs.push(body); return `__SE_DOC_${docs.length - 1}__`; },
  );
  c = c.replace(
    /<<-?\s*(['"]?)(\w+)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2[ \t]*(?=\n|$)/g,
    (_, q, tag, rest, body) => { docs.push(body); return `__SE_STDIN_${docs.length - 1}__${rest}`; },
  );
  return { cmd: c, docs };
}

function tokenize(cmd) {
  const toks = [];
  let cur = null;
  const push = () => { if (cur !== null) toks.push({ v: cur }); cur = null; };
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i];
    if (ch === "'") {
      const j = cmd.indexOf("'", i + 1);
      cur = (cur ?? '') + cmd.slice(i + 1, j < 0 ? cmd.length : j);
      i = j < 0 ? cmd.length : j;
    } else if (ch === '"') {
      let s = '';
      let j = i + 1;
      for (; j < cmd.length && cmd[j] !== '"'; j++) {
        if (cmd[j] === '\\' && '"\\$`\n'.includes(cmd[j + 1])) { if (cmd[j + 1] !== '\n') s += cmd[j + 1]; j++; }
        else s += cmd[j];
      }
      cur = (cur ?? '') + s;
      i = j;
    } else if (ch === '\\') {
      if (cmd[i + 1] !== '\n') cur = (cur ?? '') + (cmd[i + 1] ?? '');
      i++;
    } else if (ch === ' ' || ch === '\t') {
      push();
    } else if (ch === '\n' || ch === ';') {
      push(); toks.push({ op: ';' });
    } else if (ch === '&' || ch === '|') {
      push();
      if (cmd[i + 1] === ch) i++;
      toks.push({ op: ch });
    } else if (ch === '(' || ch === ')') {
      push(); toks.push({ op: ch });
    } else {
      cur = (cur ?? '') + ch;
    }
  }
  push();
  return toks;
}

function segments(toks) {
  const segs = [[]];
  for (const t of toks) {
    if (t.op) segs.push([]);
    else segs[segs.length - 1].push(t.v);
  }
  return segs.filter((s) => s.length).map((s) => {
    let i = 0;
    while (i < s.length && /^[A-Za-z_]\w*=/.test(s[i])) i++;
    return s.slice(i);
  });
}

function readValue(args, i, short, long) {
  // Returns [value, nextIndex] if args[i] is one of the options, else null.
  const a = args[i];
  for (const l of long) {
    if (a === l) return [args[i + 1], i + 2];
    if (a.startsWith(l + '=')) return [a.slice(l.length + 1), i + 1];
  }
  for (const s of short) {
    if (a === s) return [args[i + 1], i + 2];
    if (a.startsWith(s) && a.length > s.length && !a.startsWith('--')) return [a.slice(s.length), i + 1];
  }
  return null;
}

function readFileSafe(p, cwd) {
  try { return fs.readFileSync(path.resolve(cwd || '.', p), 'utf8'); } catch { return null; }
}

const GIT_VALUE_LONG = new Set(['--author', '--date', '--template', '--cleanup', '--trailer', '--fixup',
  '--squash', '--reuse-message', '--reedit-message', '--pathspec-from-file', '--gpg-sign']);

function parseGitCommit(args, ctx) {
  const msgs = [];
  for (let i = 0; i < args.length;) {
    const a = args[i];
    if (a === '--fixup' || a.startsWith('--fixup=') || a === '--squash' || a.startsWith('--squash=')
      || a === '-C' || a === '-c' || a.startsWith('--reuse-message') || a.startsWith('--reedit-message')) {
      return null;
    }
    if (a === '--message' || a.startsWith('--message=')) {
      const [v, n] = readValue(args, i, [], ['--message']); msgs.push(v ?? ''); i = n; continue;
    }
    if (a === '--file' || a.startsWith('--file=')) {
      const [v, n] = readValue(args, i, [], ['--file']);
      msgs.push(ctx.fileOrStdin(v)); i = n; continue;
    }
    if (GIT_VALUE_LONG.has(a)) { i += 2; continue; }
    if (/^-[A-Za-z]+/.test(a) && !a.startsWith('--')) {
      // A cluster of short flags, such as -am "msg" or -m"msg".
      let consumed = false;
      for (let k = 1; k < a.length; k++) {
        const f = a[k];
        if (f === 'm' || f === 'F') {
          const rest = a.slice(k + 1);
          const v = rest || args[i + 1];
          msgs.push(f === 'm' ? (v ?? '') : ctx.fileOrStdin(v));
          i += rest ? 1 : 2; consumed = true; break;
        }
        if (f === 't') { i += a.slice(k + 1) ? 1 : 2; consumed = true; break; }
      }
      if (!consumed) i++;
      continue;
    }
    i++;
  }
  const real = msgs.filter((m) => m !== null);
  if (!real.length) return null;
  return [{ type: 'commit', text: real.join('\n\n'), label: 'commit message' }];
}

function parseTitleBody(args, ctx, opt) {
  let title = null;
  let body = null;
  for (let i = 0; i < args.length;) {
    let r;
    if ((r = readValue(args, i, opt.titleShort, opt.titleLong))) { title = r[0]; i = r[1]; continue; }
    if ((r = readValue(args, i, opt.bodyShort, opt.bodyLong))) { body = r[0]; i = r[1]; continue; }
    if (opt.fileLong && (r = readValue(args, i, opt.fileShort, opt.fileLong))) { body = ctx.fileOrStdin(r[0]); i = r[1]; continue; }
    i++;
  }
  if (body === '-') body = null; // opens an editor, nothing to check yet
  return { title, body };
}

// gh api and glab api: read the title, body and description fields.
function parseApiFields(args, ctx) {
  const got = {};
  let endpoint = '';
  let method = '';
  for (let i = 0; i < args.length;) {
    let r;
    if ((r = readValue(args, i, ['-X'], ['--method']))) { method = String(r[0] || '').toUpperCase(); i = r[1]; continue; }
    const raw = readValue(args, i, ['-f'], ['--raw-field']);
    const typed = raw ? null : readValue(args, i, ['-F'], ['--field']);
    if ((r = raw || typed)) {
      const m = String(r[0] ?? '').match(/^([\w.[\]-]+)=([\s\S]*)$/);
      if (m && ['title', 'body', 'description'].includes(m[1])) {
        const fromFile = typed && m[2].startsWith('@');
        got[m[1]] = fromFile ? ctx.fileOrStdin(m[2].slice(1)) : m[2];
      }
      i = r[1]; continue;
    }
    if ((r = readValue(args, i, ['-H', '-q', '-t', '-p'], ['--header', '--jq', '--template', '--preview', '--hostname', '--input', '--cache']))) { i = r[1]; continue; }
    if (!args[i].startsWith('-') && !endpoint) endpoint = args[i];
    i++;
  }
  if (method === 'GET' || method === 'DELETE') return null;
  const text = [got.title, got.body, got.description].filter((x) => x != null && x !== '').join('\n\n');
  if (!text) return null;
  let type = 'text';
  if (/\/(comments|notes|reviews|discussions)\b/.test(endpoint)) type = 'review';
  else if (/\/(pulls|merge_requests)\b/.test(endpoint)) type = 'mr';
  else if (/\/releases\b/.test(endpoint)) type = 'changelog';
  return { type, text, label: 'text sent with the API' };
}

export function extractFromBash(command, cwd) {
  const { cmd, docs } = liftHeredocs(command);
  const restore = (v) => (v == null ? v : v.replace(/__SE_(?:DOC|STDIN)_(\d+)__/g, (_, n) => docs[+n]));
  const segs = segments(tokenize(cmd));
  const items = [];
  for (const raw of segs) {
    const seg = raw.map(restore);
    const stdinDoc = (() => {
      const t = raw.find((x) => /__SE_STDIN_\d+__/.test(x));
      return t ? restore(t.match(/__SE_STDIN_\d+__/)[0]) : null;
    })();
    const ctx = { fileOrStdin: (p) => (p === '-' ? stdinDoc : p == null ? null : readFileSafe(p, cwd)) };
    const bin = path.basename(seg[0] || '');

    if (bin === 'git') {
      let i = 1;
      while (i < seg.length && seg[i].startsWith('-')) i += ['-C', '-c', '--git-dir', '--work-tree'].includes(seg[i]) ? 2 : 1;
      if (seg[i] === 'commit') {
        const r = parseGitCommit(seg.slice(i + 1), ctx);
        if (r) items.push(...r);
      } else if (seg[i] === 'tag') {
        const { body } = parseTitleBody(seg.slice(i + 1), ctx, {
          titleShort: [], titleLong: [], bodyShort: ['-m'], bodyLong: ['--message'],
          fileShort: ['-F'], fileLong: ['--file'],
        });
        if (body) items.push({ type: 'text', text: body, label: 'tag message' });
      }
    } else if (bin === 'glab' && (seg[1] === 'mr' || seg[1] === 'issue')) {
      const sub = seg[2];
      const what = seg[1] === 'mr' ? 'MR' : 'issue';
      if (sub === 'create' || sub === 'update') {
        const { title, body } = parseTitleBody(seg.slice(3), ctx, {
          titleShort: ['-t'], titleLong: ['--title'], bodyShort: ['-d'], bodyLong: ['--description'],
        });
        const text = [title, body].filter((x) => x != null && x !== '').join('\n\n');
        if (text) items.push({ type: seg[1] === 'mr' ? 'mr' : 'text', text, label: `${what} title and description` });
      } else if (sub === 'note' || sub === 'comment') {
        const { body } = parseTitleBody(seg.slice(3), ctx, {
          titleShort: [], titleLong: [], bodyShort: ['-m'], bodyLong: ['--message'],
        });
        if (body) items.push({ type: 'review', text: body, label: `${what} comment` });
      }
    } else if ((bin === 'gh' || bin === 'glab') && seg[1] === 'release' && ['create', 'edit', 'update'].includes(seg[2])) {
      // gh: -t title, -n notes. glab: -n name, -N notes. Both: -F notes file.
      const { title, body } = parseTitleBody(seg.slice(3), ctx, bin === 'gh'
        ? { titleShort: ['-t'], titleLong: ['--title'], bodyShort: ['-n'], bodyLong: ['--notes'], fileShort: ['-F'], fileLong: ['--notes-file'] }
        : { titleShort: ['-n'], titleLong: ['--name'], bodyShort: ['-N'], bodyLong: ['--notes'], fileShort: ['-F'], fileLong: ['--notes-file'] });
      const text = [title, body].filter((x) => x != null && x !== '').join('\n\n');
      if (text) items.push({ type: 'changelog', text, label: 'release notes' });
    } else if ((bin === 'gh' || bin === 'glab') && seg[1] === 'api') {
      const r = parseApiFields(seg.slice(2), ctx);
      if (r) items.push(r);
    } else if (bin === 'gh' && (seg[1] === 'pr' || seg[1] === 'issue')) {
      const sub = seg[2];
      if (['create', 'edit', 'comment', 'review'].includes(sub)) {
        const { title, body } = parseTitleBody(seg.slice(3), ctx, {
          titleShort: ['-t'], titleLong: ['--title'], bodyShort: ['-b'], bodyLong: ['--body'],
          fileShort: ['-F'], fileLong: ['--body-file'],
        });
        const text = [title, body].filter((x) => x != null && x !== '').join('\n\n');
        const type = sub === 'comment' || sub === 'review' ? 'review' : seg[1] === 'pr' ? 'mr' : 'text';
        if (text) items.push({ type, text, label: `${seg[1] === 'pr' ? 'PR' : 'issue'} text` });
      }
    }
  }
  return items;
}

// ---------------------------------------------------------------- MCP tools

function adfText(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfText).join('');
  if (typeof node === 'object') {
    if (typeof node.text === 'string') return node.text;
    const inner = adfText(node.content);
    const block = ['paragraph', 'heading', 'listItem', 'codeBlock', 'blockquote'].includes(node.type);
    if (node.type === 'codeBlock') return '\n```\n' + inner + '\n```\n';
    if (node.type === 'heading') return '\n# ' + inner + '\n';
    if (node.type === 'listItem') return '\n- ' + inner.trim() + '\n';
    return block ? '\n' + inner + '\n' : inner;
  }
  return '';
}

// The gate reads an MCP tool call when the tool's name says two things: the
// call writes something, and the thing is a text that people read. It does
// not need a list of servers, so a new chat, mail or wiki tool is covered.
const WRITE_WORDS = new Set(['create', 'send', 'post', 'add', 'edit', 'update', 'reply', 'comment',
  'draft', 'schedule', 'publish', 'write', 'submit']);
const READ_WORDS = new Set(['get', 'list', 'search', 'find', 'read', 'fetch', 'query', 'view', 'show',
  'lookup', 'describe', 'check', 'count', 'download', 'export', 'delete', 'remove', 'resolve']);
// [type, label, words]. The first kind that matches wins.
const KINDS = [
  ['changelog', 'release notes', ['release', 'changelog']],
  ['review', 'comment', ['comment', 'note', 'review']],
  ['mr', 'PR or MR text', ['pr', 'mr', 'pullrequest', 'mergerequest']],
  ['message', 'message', ['message', 'mail', 'email', 'chat', 'dm', 'draft', 'reply']],
  ['doc', 'page', ['page', 'doc', 'document', 'canvas', 'wiki', 'confluence', 'article']],
  ['text', 'ticket', ['issue', 'ticket', 'task', 'story', 'epic', 'bug']],
  ['text', 'post', ['post', 'announcement', 'discussion']],
];
const TITLE_KEYS = new Set(['title', 'summary', 'subject', 'name', 'headline']);
const BODY_KEYS = new Set(['body', 'description', 'text', 'message', 'content', 'comment', 'commentbody',
  'note', 'notes', 'markdown', 'markdowntext', 'html', 'htmlbody', 'reply', 'answer']);

// "addOrEditJiraIssueComment" and "slack_send_message" become lists of words.
function nameWords(tool) {
  return tool.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
    .replace(/(pull|merge)[_-]?request/g, '$1request')
    .split(/[^a-z0-9]+/).filter(Boolean);
}

function mcpKind(toolName) {
  const words = nameWords(toolName.split('__').pop() || '');
  // The first action word decides: "get_comments" reads, "add_comment" writes.
  const verb = words.find((w) => WRITE_WORDS.has(w) || READ_WORDS.has(w));
  if (!verb || READ_WORDS.has(verb)) return null;
  const has = (w) => words.includes(w) || words.includes(w + 's');
  const kind = KINDS.find(([, , list]) => list.some(has));
  return kind ? { type: kind[0], label: kind[1] } : null;
}

function proseFields(input) {
  const titles = [];
  const bodies = [];
  const walk = (node, depth) => {
    if (Array.isArray(node)) { if (depth < 4) node.forEach((x) => walk(x, depth + 1)); return; }
    if (!node || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node)) {
      const key = k.toLowerCase().replace(/[_-]/g, '');
      const isTitle = TITLE_KEYS.has(key) && (key !== 'name' || depth === 0);
      if (isTitle || BODY_KEYS.has(key)) {
        const t = adfText(v).trim();
        if (t) (isTitle ? titles : bodies).push(t);
      } else if (v && typeof v === 'object' && depth < 4) {
        walk(v, depth + 1);
      }
    }
  };
  walk(input, 0);
  return [...titles, ...bodies].join('\n\n');
}

function extractFromAnyMcp(toolName, input) {
  const kind = mcpKind(toolName);
  if (!kind) return [];
  const text = proseFields(input);
  if (!text) return [];
  const issueType = String(input.issueTypeName ?? input.issue_type ?? input.issueType ?? input.type ?? '');
  const type = kind.label === 'ticket' && /bug/i.test(issueType) ? 'bug' : kind.type;
  return [{ type, text, label: `${kind.label} (${toolName.split('__').pop()})` }];
}

export function extractFromMcp(toolName, input = {}) {
  const m = toolName.match(/__(createJiraIssue|editJiraIssue|addOrEditJiraIssueComment)$/);
  if (!m) return extractFromAnyMcp(toolName, input || {});
  if (m[1] === 'addOrEditJiraIssueComment') {
    const body = adfText(input.commentBody ?? input.body ?? input.comment);
    return body.trim() ? [{ type: 'review', text: body, label: 'Jira comment' }] : [];
  }
  const f = m[1] === 'editJiraIssue' ? (input.fields || input) : input;
  const summary = adfText(f.summary);
  const description = adfText(f.description);
  const text = [summary, description].filter((x) => x && x.trim()).join('\n\n');
  if (!text) return [];
  const type = /bug/i.test(input.issueTypeName || f.issuetype?.name || '') ? 'bug' : 'story';
  return [{ type, text, label: 'Jira ticket' }];
}

// ---------------------------------------------------------------- hook mode

function stateFile(sessionId) {
  const dir = process.env.CLAUDE_PLUGIN_DATA || os.tmpdir();
  try { fs.mkdirSync(dir, { recursive: true }); } catch { /* use it anyway */ }
  return path.join(dir, `simple-english-${String(sessionId || 'none').replace(/[^\w-]/g, '')}.json`);
}

function bumpTries(sessionId, key, reset) {
  const file = stateFile(sessionId);
  let state = {};
  try { state = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* new file */ }
  if (reset) delete state[key]; else state[key] = (state[key] || 0) + 1;
  try { fs.writeFileSync(file, JSON.stringify(state)); } catch { /* best effort */ }
  return state[key] || 0;
}

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString('utf8');
}

async function hookMain() {
  const event = JSON.parse((await readStdin()) || '{}');
  const tool = event.tool_name || '';
  const input = event.tool_input || {};
  let items = [];
  if (tool === 'Bash' && typeof input.command === 'string') {
    if (!/\b(git|glab|gh)\b/.test(input.command)) return 0;
    items = extractFromBash(input.command, event.cwd);
  } else if (tool.startsWith('mcp__')) {
    items = extractFromMcp(tool, input);
  }
  if (!items.length) return 0;

  const lists = loadLists();
  const failed = [];
  for (const it of items) {
    const r = check(it.text, { type: it.type, lists });
    if (!r.pass) failed.push({ it, r });
  }
  const key = items.map((x) => x.type).join('+');
  if (!failed.length) { bumpTries(event.session_id, key, true); return 0; }

  const tries = bumpTries(event.session_id, key, false);
  const lines = ['Blocked by simple-english: the English is too hard. Rewrite the text and try again.'];
  for (const { it, r } of failed) {
    lines.push(`In the ${it.label}:`);
    for (const e of r.errors) lines.push(`- ${e}`);
  }
  if (tries < MAX_TRIES) {
    const left = MAX_TRIES - tries;
    lines.push(`This was try ${tries} of ${MAX_TRIES}. You may rewrite and try ${left} more time${left > 1 ? 's' : ''}. Keep every fact, code token and number.`);
  } else {
    lines.push(`This was try ${tries}. You have used both retries. Stop. Do not call the tool again with this text. Show the person these reasons and ask what to do.`);
  }
  process.stderr.write(lines.join('\n') + '\n');
  return 2;
}

// ---------------------------------------------------------------- CLI

function usage() {
  process.stderr.write('Usage: node check.mjs --type <' + TYPES.join('|') + '> [--original FILE] [--json] [FILE | -]\n'
    + '       node check.mjs --hook\n');
  return 3;
}

async function cliMain(argv) {
  let type = 'text';
  let original = null;
  let json = false;
  let file = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--type') type = argv[++i];
    else if (a.startsWith('--type=')) type = a.slice(7);
    else if (a === '--original') original = argv[++i];
    else if (a === '--json') json = true;
    else if (a === '-h' || a === '--help') return usage();
    else file = a;
  }
  if (!TYPES.includes(type)) return usage();
  const text = !file || file === '-' ? await readStdin() : fs.readFileSync(file, 'utf8');
  const result = check(text, { type, original: original ? fs.readFileSync(original, 'utf8') : null });
  process.stdout.write((json ? JSON.stringify(result, null, 2) : report(result)) + '\n');
  return result.pass ? 0 : 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  if (argv[0] === '--hook') {
    hookMain().then((code) => process.exit(code)).catch((err) => {
      // A crash must not let hard text through. hooks.json also sets onFailure: block.
      process.stderr.write(`simple-english checker failed: ${err && err.message}. The save is blocked. Show this to the person.\n`);
      process.exit(2);
    });
  } else {
    cliMain(argv).then((code) => process.exit(code));
  }
}
