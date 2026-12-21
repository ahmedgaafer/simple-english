<p align="center"><img src="assets/social-preview.png" alt="simple-english: plain English for AI-written commits, MR and PR descriptions and Jira tickets" width="100%"></p>

# simple-english

<p align="center">
  <a href="https://github.com/ahmedgaafer/simple-english/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/ahmedgaafer/simple-english?color=3ddc97"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/ahmedgaafer/simple-english?color=3ddc97"></a>
  <a href="#4-how-to-install-and-set-up"><img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude_Code-plugin-1e2a44"></a>
  <a href="#use-the-skill-in-other-agents"><img alt="Agent Skills" src="https://img.shields.io/badge/Agent_Skills-SKILL.md-1e2a44"></a>
  <img alt="Node 18 or later" src="https://img.shields.io/badge/node-%3E%3D18-1e2a44">
  <img alt="No npm packages" src="https://img.shields.io/badge/dependencies-none-3ddc97">
</p>

A Claude Code plugin that makes AI-written commits, merge requests, pull requests and Jira tickets use simple English. A gate blocks the save when the text is too hard to read, and Claude rewrites it.

## Quick install

In Claude Code, run:

```text
/plugin marketplace add ahmedgaafer/simple-english
/plugin install simple-english@simple-english
```

Then start a new session. Other ways to install are in [section 4](#4-how-to-install-and-set-up).

## Contents

1. [Skill overview](#1-skill-overview)
2. [What it does](#2-what-it-does)
   - [The four parts](#the-four-parts)
   - [What the gate checks](#what-the-gate-checks)
   - [What blocks a save and what only warns](#what-blocks-a-save-and-what-only-warns)
   - [What never changes](#what-never-changes)
3. [Examples](#3-examples)
   - [Results](#results)
   - [Commit message](#commit-message)
   - [MR description](#mr-description)
   - [Jira bug ticket](#jira-bug-ticket)
4. [How to install and set up](#4-how-to-install-and-set-up)
   - [Requirements](#requirements)
   - [Install for yourself](#install-for-yourself)
   - [Install for one repo](#install-for-one-repo)
   - [Install for a whole organization](#install-for-a-whole-organization)
   - [Use the skill without the plugin](#use-the-skill-without-the-plugin)
   - [Use the skill in other agents](#use-the-skill-in-other-agents)
   - [Check commits that people write](#check-commits-that-people-write)
   - [Change the rules](#change-the-rules)
   - [Run the checker by hand](#run-the-checker-by-hand)
5. [Licence](#licence)

## 1. Skill overview

AI assistants write text that is hard to read. The text is long, it uses uncommon words, and many of its words say nothing. People skim it, and they miss the one line that matters, such as a risk or a breaking change.

This plugin fixes the text that people read every day: commit messages, MR and PR descriptions, Jira tickets, review comments, release notes and status updates.

Simple English here means plain English that a busy engineer, or a reader whose first language is not English, understands in one pass. It uses common words, one idea in each sentence, and the most important fact first. Code, technical terms and facts stay exactly as they are.

Simple does not mean short. The plugin deletes words that carry no information. It keeps or adds words that carry meaning, such as the steps to see a bug or the risk of a change.

The rules come from five sources: the ISO 24495-1 plain language standard, the GOV.UK style guide and the US federal plain language guidelines. The other two are ASD-STE100 Simplified Technical English and the Wikipedia list of signs of AI writing.

## 2. What it does

### The four parts

| Part | What it does |
|---|---|
| Skill (`skills/simple-english`) | Holds 12 rules, the word lists, the shape of each kind of text and before and after examples. Claude loads it when it writes text that people read. |
| Always-on rule (`hooks/rule.txt`) | A SessionStart hook adds five lines to Claude's context when a session starts. They tell Claude to use the skill for that text and to follow the same rules in its replies. |
| Gate (`hooks/hooks.json`) | PreToolUse hooks run the checker before each save. If the check fails, the hook blocks the save and tells Claude why. Claude rewrites the text and tries again. |
| Checker (`scripts/check.mjs`) | One Node script with no npm packages. The skill, the gate and the optional git hook all run it, so the same rules apply everywhere. |

When a check fails, nothing is lost. The tool call does not run, so Claude makes no commit and changes no MR or ticket. Claude gets a message like this one:

```text
Blocked by simple-english: the English is too hard. Rewrite the text and try again.
In the commit message:
- "seamless" is on the filler list. Delete it, or replace it with a fact.
- The commit subject starts with "fixed". Write it as a command, such as "Fix", not "Fixed" or "This fixes".
This was try 1 of 3. You may rewrite and try 2 more times. Keep every fact, code token and number.
```

Claude may retry two times. After the third failed try, the message tells Claude to stop and show the reasons to you.

The gate does not check Claude's chat replies. A check on every reply would slow the chat, so the always-on rule only asks Claude to follow the skill there.

### What the gate checks

| Text | Tool call the gate reads |
|---|---|
| Commit message | `git commit` with `-m`, `-F`, a heredoc, or `--amend` |
| MR title, description and comments | `glab mr create`, `glab mr update`, `glab mr note` |
| PR and issue title, body and comments | `gh pr create`, `gh pr edit`, `gh pr comment`, `gh issue create` and the like |
| Jira tickets and comments | the Atlassian tools `createJiraIssue`, `editJiraIssue` and `addOrEditJiraIssueComment` |

The gate does not block reading, code edits, tests or `git push`.

### What blocks a save and what only warns

These errors block the save:

- a word or phrase from the filler list, such as "seamless", "delve", "It is worth noting" or "This MR introduces"
- a sentence over 25 words
- a commit subject over 72 characters, with a full stop at the end, or not written as a command
- no blank line after a commit subject
- an emoji in a heading or a title
- a lost fact: a code token, number, path, URL or ticket key from the original is missing (only when you give the original with `--original`)

These only warn:

- a word from the swap list, such as "utilize" (write "use") or "in order to" (write "to")
- sentences over 20 words on average
- a reading grade over 10, from the Automated Readability Index
- more than one long dash
- passive voice
- a bold label on every bullet
- a commit subject over 50 characters
- an MR description over 250 words with no headings

The checker never reads code blocks, text in backticks, URLs, quoted text or trailers such as `Signed-off-by`. Every blocking check is a word count or a pattern match, so the result is the same on every run. A reading score alone never blocks a save.

### What never changes

The rewrite changes wording only. The skill tells Claude to keep these exactly as they are:

- code, names, file paths, flags, config keys, SQL and regexes
- error messages, log lines and stack traces
- numbers, units, versions, dates, hashes, ticket keys and URLs
- quotes from users, specs and reviewers
- MUST, SHOULD and MAY
- real limits, such as "Not tested on Windows"
- "not", "unless" and "only if"
- the repo's own commit style and templates

If a fact is missing, Claude asks for it. It never invents one.

## 3. Examples

To make these examples, two separate Claude agents got the same task. The input was a real-looking bug report, the code diff and the test results for an `invoice-service`. Each agent wrote a Jira bug ticket, a commit message and an MR description.

- The first agent wrote the way Claude writes by default. It did not see the skill.
- The second agent loaded the skill and ran the checker on each text, as the skill says.

Neither agent saw the other's work. The full input is in [`examples/input.md`](examples/input.md), and all six texts are in [`examples/`](examples/).

### Results

| Text | Without the skill | With the skill |
|---|---|---|
| Jira bug ticket | 329 words, blocked, 1 error, grade 7 | 149 words, passes, grade 3.7 |
| Commit message | 104 words, passes, 2 warnings, grade 9.2 | 49 words, passes, grade 5.4 |
| MR description | 258 words, blocked, 9 errors, grade 6.6 | 131 words, passes, grade 2.6 |

Grade is the reading grade from the Automated Readability Index. Lower is easier.

The texts without the skill are not bad. They hold the right facts. But they repeat those facts in many places, and two of the three would not pass the gate. The texts with the skill keep the same facts, including the 312 old PDFs that still need a fix, in about half the words.

### Commit message

Without the skill:

```text
fix(pdf): use customer timezone for invoice issue date

The PDF renderer derived the issue date from
`invoice.created_at.toISOString().slice(0, 10)`, which always yields
the UTC date. For customers east of UTC (e.g. Africa/Cairo,
Asia/Dubai), invoices created between local midnight and their UTC
offset displayed the previous day's date.

Format the issue date with `Intl.DateTimeFormat` using the
customer's IANA `timezone`, falling back to UTC when none is set.
The `en-CA` locale keeps the existing YYYY-MM-DD output format.

Add tests for the timezone-aware conversion and the UTC fallback.

Note: this does not regenerate previously issued PDFs (312 affected
in February). That will be handled separately pending a decision
from Finance.

Refs: BILL-482
```

With the skill:

```text
fix(pdf): use customer time zone for issue date

The PDF showed the UTC date. Customers east of UTC saw the previous
day for invoices created between 00:00 local time and their UTC
offset. Format created_at in the customer's timezone column, and
fall back to UTC when it is empty.

Refs: BILL-482
```

### MR description

<details>
<summary>Without the skill (258 words, blocked)</summary>

````markdown
## fix(pdf): use customer timezone for invoice issue date

### 🔗 Related Ticket

[BILL-482](https://jira.example.com/browse/BILL-482)

### 📝 Summary

This MR fixes a bug where PDF invoices displayed the issue date in **UTC** instead of the **customer's local timezone**. Customers east of UTC (e.g., Cairo, Dubai) were seeing the previous day's date on invoices created shortly after local midnight.

### 🐛 Problem

`renderInvoice.js` computed the issue date with:

```js
invoice.created_at.toISOString().slice(0, 10)
```

Since `toISOString()` always returns UTC, the existing `customers.timezone` column was effectively ignored.

**Example:** An invoice created at `00:30` on 1 March in `Africa/Cairo` (`2026-02-28T22:30:00Z`) was rendered as `2026-02-28`.

Finance has identified **312 invoices** in February affected by this issue.

### ✅ Solution

- Replaced the UTC-based formatting with `Intl.DateTimeFormat`, passing `customer.timezone` as the `timeZone` option.
- Fall back to `'UTC'` when the customer has no timezone configured, preserving existing behavior for those customers.
- Used the `en-CA` locale to keep the `YYYY-MM-DD` output format unchanged.

### 📂 Changes

| File | Change |
|------|--------|
| `src/pdf/renderInvoice.js` | Format issue date in the customer's timezone |
| `test/pdf/renderInvoice.test.js` | Add tests for timezone conversion and UTC fallback |

### 🧪 Testing

- Added unit test: invoice at `2026-02-28T22:30:00Z` for an `Africa/Cairo` customer renders as `2026-03-01`.
- Added unit test: customer with no timezone falls back to the UTC date.
- `npm test` → **128 passing** ✅

### ⚠️ Out of Scope

- **Historical PDFs are not regenerated.** The 312 affected February invoices will require a separate backfill script and a decision from Finance on how to handle corrected invoices. This will be tracked in a follow-up ticket.

### 📋 Checklist

- [x] Code follows project conventions
- [x] Unit tests added/updated
- [x] All tests pass locally
- [ ] Reviewed by at least one team member
- [ ] Follow-up ticket created for regenerating affected PDFs
````

</details>

<details open>
<summary>With the skill (131 words, passes)</summary>

````markdown
fix(pdf): use customer time zone for issue date

## Why
The PDF invoice shows the UTC date, not the customer's local date. An invoice created in Cairo on 1 March at 00:30 local time shows 28 February. Finance found 312 invoices with a wrong date in February.

## What changed
- `renderInvoice` formats `invoice.created_at` with `Intl.DateTimeFormat` in the customer's `timezone` (an IANA name, such as `Africa/Cairo`).
- If the customer has no time zone, it uses UTC.
- Two new tests cover the Cairo case and the UTC fallback.

## How to test
Run `npm test`. All 128 tests must pass. The test `uses the customer time zone for the issue date` expects `2026-03-01` for `2026-02-28T22:30:00Z` in `Africa/Cairo`.

## Risk
This fixes new PDFs only. The 312 old PDFs still show the wrong date. Fixing them needs a separate script and a decision from Finance.

Ticket: BILL-482
````

</details>

### Jira bug ticket

<details>
<summary>Without the skill (329 words, blocked)</summary>

````markdown
# [BUG] PDF invoices display incorrect issue date for customers in timezones east of UTC

## Summary

PDF invoices generated by `invoice-service` display the issue date in UTC rather than in the customer's local timezone. As a result, customers located east of UTC (e.g., Cairo, Dubai) see the **previous day's date** on invoices created between local midnight and their UTC offset.

## Environment

- **Service:** `invoice-service` (Node.js / Express / PostgreSQL)
- **Component:** PDF rendering (`src/pdf/renderInvoice.js`)
- **Reported by:** Support (via Slack)

## Steps to Reproduce

1. Use a customer whose `timezone` is set to an IANA zone east of UTC (e.g., `Africa/Cairo`, UTC+2).
2. Create an invoice at **00:30 local time on 1 March** (i.e., `2026-02-28T22:30:00Z`).
3. Generate the PDF invoice.

## Expected Behavior

The issue date on the PDF should reflect the customer's local date: **2026-03-01**.

## Actual Behavior

The issue date on the PDF shows the UTC date: **2026-02-28**.

## Impact

- Affects customers in all timezones **east of UTC** (confirmed: Cairo, Dubai).
- Customers in UTC/London are **not** affected.
- Finance has identified **312 invoices** issued in February with an incorrect date.
- Potential implications for accounting, tax reporting, and customer trust.

## Root Cause

In `src/pdf/renderInvoice.js`, the issue date is derived via:

```js
invoice.created_at.toISOString().slice(0, 10)
```

`toISOString()` always returns the UTC representation, so the customer's local date is never considered. The `customers.timezone` column (IANA timezone name) exists but is not used during rendering.

## Proposed Fix

- Format `invoice.created_at` using `Intl.DateTimeFormat` with `timeZone` set to `customer.timezone`.
- Fall back to `UTC` when the customer has no timezone configured.
- Add unit tests covering both the timezone-aware path and the UTC fallback.

## Out of Scope / Follow-up

- Regenerating the 312 affected historical PDFs. This requires a separate backfill script and a decision from Finance on how corrected invoices should be handled (re-issue, credit note, etc.). A follow-up ticket should be created.

## Acceptance Criteria

- [ ] PDF issue date reflects the customer's local date based on `customers.timezone`.
- [ ] Invoices for customers without a timezone fall back to the UTC date.
- [ ] Unit tests cover the timezone conversion and fallback behavior.
- [ ] All existing tests pass.
````

</details>

<details open>
<summary>With the skill (149 words, passes)</summary>

````markdown
Title: PDF invoice shows the UTC date, not the customer's local date

Environment: invoice-service, PDF invoices. Customers in Cairo and Dubai report it. Customers in London are not affected.

Steps:
1. Use a customer with `timezone` set to `Africa/Cairo`.
2. Create an invoice on 1 March at 00:30 local time.
3. Open the PDF invoice.

Expected: the issue date is 1 March.
Actual: the issue date is 28 February.

How often: every time, for customers east of UTC, for invoices created between 00:00 local time and their UTC offset. Finance found 312 invoices with a wrong date in February.

Cause: `src/pdf/renderInvoice.js` formats `invoice.created_at` with `toISOString().slice(0, 10)`. This gives the UTC date. The code does not read the customer's `timezone` column (an IANA name, such as `Africa/Cairo`).

Open question: the 312 old PDFs still show the wrong date. Fixing them needs a separate script and a decision from Finance.
````

</details>

More pairs, sentence by sentence, are in [`references/examples.md`](skills/simple-english/references/examples.md).

## 4. How to install and set up

### Requirements

- Claude Code or Cowork. The hooks load there. In plain chat on claude.ai, only the skill works and nothing checks the text.
- Node 18 or later.
- Claude Code v2.1.295 or later for `onFailure: block`. With it, a checker that crashes or times out blocks the save. The checker also blocks on its own errors, so older versions are safe for crashes but not for timeouts.

### Install for yourself

Run these two commands in Claude Code:

```text
/plugin marketplace add ahmedgaafer/simple-english
/plugin install simple-english@simple-english
```

Then start a new session. The plugin works in all your projects. To turn it off, run `/plugin disable simple-english@simple-english`.

### Install for one repo

Add this to the repo's `.claude/settings.json` and commit it:

```json
{
  "extraKnownMarketplaces": {
    "simple-english": {
      "source": { "source": "github", "repo": "ahmedgaafer/simple-english" }
    }
  },
  "enabledPlugins": {
    "simple-english@simple-english": true
  }
}
```

Each person who opens the repo trusts the folder and installs the plugin once. A person can turn it off in their own settings.

### Install for a whole organization

There are two routes, and you can use both. Members cannot turn the plugin off on either route.

1. Claude Code managed settings. Put the same two keys, `extraKnownMarketplaces` and `enabledPlugins`, in server-managed settings, an MDM policy or a managed settings file.
2. The Required setting in the claude.ai organization settings. This covers chat, Cowork and the Claude Code sessions that sync from the account. Organization sync accepts only a private or internal marketplace repository. So keep a small private marketplace repository that lists this public repository as the plugin source, and set the plugin to Required.

Both routes need an organization Owner. If a person turns off all hooks, that is their choice. The gate does not try to stop it.

### Use the skill without the plugin

You can copy only the skill. You get the rules and the checker, but no gate and no always-on rule.

- Claude Code, for all projects: copy `skills/simple-english` to `~/.claude/skills/simple-english`.
- Claude Code, for one repo: copy it to `.claude/skills/simple-english`.
- Claude apps: zip the `skills/simple-english` folder and upload it as a skill.

### Use the skill in other agents

The skill folder follows the Agent Skills format: a `SKILL.md` file with a name and a description, plus reference files and a script. Other coding agents that read `SKILL.md` files, such as Codex, Gemini CLI and Cursor, can use it too.

1. Copy `skills/simple-english` to the folder where your agent looks for skills. Your agent's docs name that folder.
2. Install Node 18 or later, so the agent can run `scripts/check.mjs`.

The rules, the word lists and the checker work the same way. The gate and the always-on rule are Claude Code hooks, so other agents do not block a save. Use the [git hook](#check-commits-that-people-write) to check commits there.

### Check commits that people write

The same checker can run as a git `commit-msg` hook. Run this in a repo:

```sh
cp git-hooks/commit-msg .git/hooks/commit-msg
chmod +x .git/hooks/commit-msg
```

If the checker is not in that repo, set `SIMPLE_ENGLISH_CHECK` to the path of `check.mjs`.

### Change the rules

- Word lists: edit [`references/words.md`](skills/simple-english/references/words.md). A word in the filler lists blocks a save. A word in the swap table only warns. You do not need to touch the code.
- Limits: edit `LIMITS` at the top of [`scripts/check.mjs`](skills/simple-english/scripts/check.mjs). The defaults are 25 words for a sentence, 20 on average, grade 10, and 72 and 50 characters for a commit subject.
- Shapes: edit [`references/text-types.md`](skills/simple-english/references/text-types.md).

The words that AI overuses change from model to model. Check `words.md` when you move to a new model.

There is no allow-list. If a word is also a normal term in your work, list it only inside a filler phrase. For example, the list has "harness the power" but not "harness".

### Run the checker by hand

```sh
node skills/simple-english/scripts/check.mjs --type commit message.txt
node skills/simple-english/scripts/check.mjs --type mr --original old.md new.md
echo "Fixed the bug." | node skills/simple-english/scripts/check.mjs --type commit
```

The types are `commit`, `mr`, `bug`, `story`, `review`, `changelog`, `status` and `text`. Add `--json` for output a script can read. The exit code is 0 on a pass and 1 on an error.

To run the tests:

```sh
npm test
```

## Licence

MIT. See [LICENSE](LICENSE).
