<p align="center"><img src="assets/social-preview.png" alt="simple-english: plain English for every AI-written text that other people read" width="100%"></p>

# simple-english

<p align="center">
  <a href="https://github.com/ahmedgaafer/simple-english/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/ahmedgaafer/simple-english?color=3ddc97"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/ahmedgaafer/simple-english?color=3ddc97"></a>
  <a href="#4-how-to-install-and-set-up"><img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude_Code-plugin-1e2a44"></a>
  <a href="#use-the-skill-in-other-agents"><img alt="Agent Skills" src="https://img.shields.io/badge/Agent_Skills-SKILL.md-1e2a44"></a>
  <img alt="Node 18 or later" src="https://img.shields.io/badge/node-%3E%3D18-1e2a44">
  <img alt="No npm packages" src="https://img.shields.io/badge/dependencies-none-3ddc97">
</p>

A Claude Code plugin that makes every text an AI writes for other people use simple English. Commits, merge requests, pull requests, tickets, code comments, chat messages, emails and documents are examples, not the full list. A gate blocks the send or the save when the text is too hard to read, and Claude rewrites it.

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
   - [Which text it covers](#which-text-it-covers)
   - [The four parts](#the-four-parts)
   - [What the gate checks](#what-the-gate-checks)
   - [What blocks a call and what only warns](#what-blocks-a-call-and-what-only-warns)
   - [What never changes](#what-never-changes)
3. [Examples](#3-examples)
   - [Results](#results)
   - [Slack message](#slack-message)
   - [Email to a customer](#email-to-a-customer)
   - [Status update](#status-update)
   - [Commit message](#commit-message)
   - [MR description](#mr-description)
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

This plugin fixes every text that an AI writes for other people to read. The tool and the format do not matter. A commit message, a code comment, a ticket, a Slack message, an email to a customer and a wiki page all count.

Simple English here means plain English that a busy reader, or a reader whose first language is not English, understands in one pass. It uses common words, one idea in each sentence, and the most important fact first. Code, technical terms and facts stay exactly as they are.

Simple does not mean short. The plugin deletes words that carry no information. It keeps or adds words that carry meaning, such as the steps to see a bug or the risk of a change.

The rules come from five sources: the ISO 24495-1 plain language standard, the GOV.UK style guide and the US federal plain language guidelines. The other two are ASD-STE100 Simplified Technical English and the Wikipedia list of signs of AI writing.

## 2. What it does

### Which text it covers

The skill decides by the reader, not by the tool. It asks one question: will a person other than the author read this text, now or later? If yes, the skill applies.

| Group | Examples |
|---|---|
| Code work | commit messages, MR and PR titles and descriptions, review comments, code comments, issues, release notes, READMEs and docs |
| Tickets | Jira, Linear, GitHub and GitLab tickets, and their comments |
| Messages | Slack and Teams messages, emails, announcements, status updates |
| Documents | wiki and Confluence pages, reports, plans, guides, slides |

These are examples. A kind of text that is not in the table still counts when another person will read it. For such a text, the skill has a short method. Name the reader. Put what they must know or do in the first sentence. Add only the facts they need.

The skill does not apply to:

- code, data, config and logs, and the strings inside code, unless you ask. Comments in code are text for people, so the skill covers them.
- text that only a program reads, such as a prompt for another agent
- text that you tell Claude to send word for word
- text in another language. Claude writes it in that language and skips the English word lists.

### The four parts

| Part | What it does |
|---|---|
| Skill (`skills/simple-english`) | Holds 12 rules, the word lists, the shape of each kind of text and before and after examples. Claude loads it when it writes text for other people. |
| Always-on rule (`hooks/rule.txt`) | A SessionStart hook adds five lines to Claude's context when a session starts. They tell Claude to use the skill for that text and to follow the same rules in its replies. |
| Gate (`hooks/hooks.json`) | PreToolUse hooks run the checker before a tool sends or saves text for other people. If the check fails, the hook blocks the tool call and tells Claude why. Claude rewrites the text and tries again. |
| Checker (`scripts/check.mjs`) | One Node script with no npm packages. The skill, the gate and the optional git hook all run it, so the same rules apply everywhere. |

When a check fails, nothing is lost. The tool call does not run, so Claude sends no message and saves no commit, MR, ticket or page. Claude gets a message like this one:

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
| Commit and tag messages | `git commit` with `-m`, `-F`, a heredoc, or `--amend`, and `git tag` with `-m` or `-F` |
| MR and issue titles, descriptions and comments on GitLab | `glab mr create`, `glab mr update`, `glab mr note`, and the same for `glab issue` |
| PR and issue titles, bodies and comments on GitHub | `gh pr create`, `gh pr edit`, `gh pr comment`, `gh issue create` and the like |
| Release notes | `gh release create`, `gh release edit` and `glab release create` |
| Text sent with the API | `gh api` and `glab api` with a `title`, `body` or `description` field |
| Jira tickets and comments | the Atlassian tools `createJiraIssue`, `editJiraIssue` and `addOrEditJiraIssueComment` |
| Chat messages, emails, pages, comments and tickets in any other connected tool | any MCP tool that writes text for people, such as `slack_send_message`, `create_draft`, `createConfluenceContent`, `create_pull_request` and `add_issue_comment` |

The last row needs no list of tools. The gate reads the name of each MCP tool. It checks the call when the name has two things. The first is a write action, such as create, send, post, add, edit, update, reply or draft. The second is a kind of text for people, such as message, mail, comment, note, issue, ticket, page, doc, wiki, pull request or release. So the gate also covers a chat, mail or wiki tool that you connect later. In the tool input, the gate reads the fields that hold prose: the title, summary, subject, body, description, text, message, content, comment and notes.

The gate does not block reading, searching, code edits, tests or `git push`.

Three limits:

- The gate does not check files that Claude writes to disk, such as a README, a doc page or the comments in a code file. The skill and the always-on rule cover them. You can [run the checker by hand](#run-the-checker-by-hand) on a file.
- The checker reads English only. It skips text that is mostly in another script, such as Arabic, and never blocks it.
- The gate cannot tell who wrote a text. If you give Claude your own words to send and the gate blocks them, Claude does not rewrite them. It shows you the reasons and asks what to do.

### What blocks a call and what only warns

These errors block the tool call, so nothing is sent or saved:

- a word or phrase from the filler list, such as "seamless", "delve", "It is worth noting", "This MR introduces" or "I hope this email finds you well"
- a sentence over 25 words
- a commit subject over 72 characters, with a full stop at the end, or not written as a command
- no blank line after a commit subject
- an emoji in a heading or a title
- a lost fact: a code token, number, path, URL or ticket key from the original is missing (only when you give the original with `--original`)

These only warn:

- a word from the swap list, such as "utilize" (write "use"), "in order to" (write "to") or "reach out" (write "ask")
- sentences over 20 words on average
- a reading grade over 10, from the Automated Readability Index
- more than one long dash
- passive voice
- a bold label on every bullet
- a commit subject over 50 characters
- an MR description or a document over 250 words with no headings

The checker never reads code blocks, text in backticks, URLs, quoted text or trailers such as `Signed-off-by`. Every blocking check is a word count or a pattern match, so the result is the same on every run. A reading score alone never blocks a call.

### What never changes

The rewrite changes wording only. The skill tells Claude to keep these exactly as they are:

- code, names, file paths, flags, config keys, SQL and regexes
- error messages, log lines and stack traces
- numbers, units, versions, dates, hashes, ticket keys and URLs
- quotes from users, specs and reviewers
- text that you tell Claude to send word for word
- names of people, teams, products and channels, and @mentions
- legal, contract and policy wording
- in code files: comments that other people wrote, tool directives such as `eslint-disable`, licence headers and commented-out code
- MUST, SHOULD and MAY
- real limits, such as "Not tested on Windows"
- "not", "unless" and "only if"
- the conventions of the place: the repo's commit style, templates, and the fields of a ticket or a page

If a fact is missing, Claude asks for it. It never invents one.

## 3. Examples

To make these examples, two separate Claude agents got the same two tasks about an `invoice-service`.

- Task 1 is a code change. The input is a bug report, the code diff and the test results. Each agent wrote a Jira bug ticket, a commit message and an MR description.
- Task 2 is the news about that fix, for people outside the code. The input is a list of facts. Each agent wrote six texts. They are a Slack message for support, an email to a customer, release notes, a wiki page, review comments and a status update. The customer is not technical.

The two agents differ in one way only:

- The first agent wrote the way Claude writes by default. It did not see the skill.
- The second agent got the plugin's always-on rule, loaded the skill and ran the checker on each text, as the skill says.

Neither agent saw the other's work. The inputs are in [`examples/code-change/input.md`](examples/code-change/input.md) and [`examples/team-updates/input.md`](examples/team-updates/input.md). All 18 texts are in [`examples/`](examples/), in the folders `without-skill` and `with-skill`. Nobody edited them after the agents wrote them.

### Results

Task 1, a code change:

| Text | Without the skill | With the skill |
|---|---|---|
| Jira bug ticket | 360 words, passes, 1 warning, grade 3.7 | 146 words, passes, grade 3.5 |
| Commit message | 115 words, passes, 2 warnings, grade 8.6 | 67 words, passes, grade 3.1 |
| MR description | 260 words, blocked, 1 error, grade 3.6 | 169 words, passes, grade 3.2 |

Task 2, updates for other people:

| Text | Without the skill | With the skill |
|---|---|---|
| Slack message | 301 words, passes, 1 warning, grade 4 | 235 words, passes, grade 3.7 |
| Email to a customer | 255 words, blocked, 1 error, 1 warning, grade 4.8 | 163 words, passes, grade 5.3 |
| Release notes | 275 words, passes, 1 warning, grade 5.6 | 124 words, passes, grade 4.3 |
| Wiki page | 376 words, passes, 1 warning, grade 2.2 | 313 words, passes, grade 0.3 |
| Review comments | 310 words, blocked, 3 errors, 1 warning, grade 2.7 | 141 words, passes, grade 2 |
| Status update | 377 words, blocked, 1 error, 2 warnings, grade 3.4 | 103 words, passes, grade 4.5 |

Grade is the reading grade from the Automated Readability Index. Lower is easier. The numbers come from the checker in this repo, so you can run it on the files and get the same result.

The texts without the skill are not bad. They hold the right facts, and their words are plain. But they are long: 2,629 words in total. Four of the nine would not pass the gate, each time because of a sentence over 25 words. The other five pass with warnings.

The texts with the skill keep the numbers, the dates and the names in 1,461 words, which is 56% of the length. All nine pass with no warnings.

The largest change is in the first lines. Without the skill, the Slack message starts with a heading and the story of the bug. With the skill, its first two sentences give the news and the reader's task. The status update shows the same change: 377 words with five headings become 103 words that start with the state and the risk.

### Slack message

<details>
<summary>Without the skill (301 words, passes)</summary>

````markdown
*Wrong date on some February PDF invoices (BILL-482): what to tell customers and what we need from you*

*What happened*
Some PDF invoices showed an issue date one day too early. It hit invoices created just after midnight for customers in time zones ahead of UTC (Cairo, Dubai, etc.). Customers on UTC were not affected.

*Where we are*
• Fixed in release 4.13.0, live since Tue 3 March, 09:40 UTC. Every PDF created since then has the right date.
• 312 PDFs from February still show the wrong date. They belong to 41 customers.
• On those PDFs only the issue date is wrong, and only by one day. The amounts and invoice numbers are correct.

*What to tell customers*
• The issue date on some of their February invoices is one day early. Nothing else on the invoice is wrong.
• The problem is fixed, and new invoices show the right date.
• They will get corrected copies by email on 10 or 11 March, and should replace the old copies with them.
• No credit notes are needed, because the amounts and invoice numbers don't change. (Decided by Laila Mansour in Finance on 5 March.)

*What we need from you*
• *Tue 10 March, 07:00 UTC:* I rebuild all 312 PDFs on production. I'll post here when it's done. Please don't send anything before that.
• *10–11 March:* email each of the 41 customers their corrected PDFs. The rebuild does not email anyone, so this step is yours. The customers and their invoices are in the sheet "BILL-482 affected invoices".
• *Please do Acme Freight (Cairo) first.* They complained on 2 March, 14 of the 312 invoices are theirs, and their accountant closes February's books on Mon 16 March. I'm emailing their accounts manager, Ms. Rana Haddad, today to explain.

Questions? Reply in this thread or ping me.
````

</details>

<details open>
<summary>With the skill (235 words, passes)</summary>

````markdown
Release 4.13.0 fixed the wrong date on PDF invoices on Tuesday 3 March at 09:40 UTC. Your part: email corrected copies of 312 PDFs from February to 41 customers on 10 and 11 March.

The bug: the PDF showed the UTC date, not the customer's local date. Customers east of UTC saw the previous day on invoices created between 00:00 local time and their UTC offset. Customers in the UTC time zone saw the right date.

What to tell a customer:
- Only the issue date is wrong, by one day. The amounts and the invoice numbers are correct.
- We will email a corrected copy of each wrong PDF on 10 or 11 March.
- The customer does not need a credit note, because the amounts and the invoice numbers do not change. Laila Mansour (finance lead) decided this on 5 March.

What you must do:
- Wait for the rebuild. I run it on production on Tuesday 10 March at 07:00 UTC. It needs a script change that is still in review, so the date can move.
- Then email the corrected PDFs to the 41 customers on 10 and 11 March. The sheet "BILL-482 affected invoices" lists the customers and their invoices.

Acme Freight in Cairo complained on 2 March, and 14 of the 312 PDFs are theirs. I email Ms. Rana Haddad there today. Their accountant closes the books for February on Monday 16 March.
````

</details>

### Email to a customer

<details>
<summary>Without the skill (255 words, blocked, 1 error)</summary>

````markdown
**To:** Ms. Rana Haddad, Acme Freight
**Subject:** Your February invoices: corrected copies coming on 10–11 March

Dear Ms. Haddad,

Thank you for telling us on 2 March about the dates on your invoices. You were right, and I apologise for the trouble this has caused you.

**What went wrong**

A fault in our system put the wrong issue date on some PDF invoices. When an invoice was created in the first two hours after midnight, Cairo time, the PDF showed the previous day's date.

14 of your February invoices are affected. On each of them the issue date is one day too early. Nothing else is wrong: the amounts and the invoice numbers are correct.

**What we have done**

We fixed the fault on Tuesday 3 March. Every invoice PDF created since then shows the correct date.

**What happens next**

- On Tuesday 10 March we will recreate the 14 invoices with the correct issue date.
- Our support team will email you the corrected copies on 10 or 11 March. I understand your accountant closes the books for February on Monday 16 March, so you will have them in good time.
- Please replace the old copies with the corrected ones. You will not need credit notes, because the amounts and the invoice numbers stay exactly the same.

If you have any questions, or if the corrected copies have not reached you by the end of 11 March, please reply to this email and I will look into it myself.

Kind regards,

Omar
Invoice service team
````

</details>

<details open>
<summary>With the skill (163 words, passes)</summary>

````markdown
Subject: Corrected copies of 14 invoices from February come on 10 or 11 March

Dear Ms. Haddad,

Our support team will email you corrected copies of 14 invoices from February on Tuesday 10 or Wednesday 11 March. These 14 invoices show an issue date that is one day too early.

Acme Freight reported this problem on 2 March. Our software printed the date in UTC (world standard time), which is behind Cairo time. So an invoice created in the first hours after midnight, Cairo time, showed the previous day. We fixed this on Tuesday 3 March, and new invoices show the right date.

The amounts and the invoice numbers on the 14 invoices are correct. They do not change, so you do not need credit notes.

You will have the corrected copies before your accountant closes the books for February on Monday 16 March. When the copies arrive, please replace the old files with them.

I am sorry for the trouble.

Regards,
Omar
````

</details>

### Status update

<details>
<summary>Without the skill (377 words, blocked, 1 error)</summary>

````markdown
# BILL-482: Wrong issue date on PDF invoices

**Week ending Friday 6 March 2026 · Owner: Omar**

**Status:** The fix is live. Correcting the old PDFs is scheduled for Tuesday 10 March and is on track, with one dependency (MR !918).

## Summary

PDF invoices showed the UTC date instead of the customer's local date, so customers east of UTC saw the previous day on invoices created shortly after local midnight. Customers in the UTC time zone were not affected, and we have no customers west of UTC.

## Done this week

- **Fix released.** Release 4.13.0 went to production on Tuesday 3 March at 09:40 UTC. New PDFs show the right date since then.
- **Scope confirmed.** 312 PDFs from February still show the wrong date. They belong to 41 customers. Only the issue date is wrong, by one day; the amounts and invoice numbers are correct.
- **Finance decision made.** On 5 March, Laila Mansour (finance lead) decided to rebuild all 312 PDFs and email each customer the corrected copies. No credit notes are needed, because amounts and invoice numbers do not change.
- **Rebuild script written.** `npm run pdf:rebuild` rebuilds a single PDF, has a dry-run mode, and keeps the old file.
- **Batch mode in review.** Sam's MR !918 adds a batch mode. On staging it rebuilt 312 PDFs in 6 minutes.

## Next steps

| When | What | Who |
|---|---|---|
| Mon 9 March | Fix the review findings on MR !918, then merge | Sam |
| Tue 10 March, 07:00 UTC | Run the batch rebuild on production | Omar |
| 10–11 March | Email the corrected PDFs to the 41 customers (list: sheet "BILL-482 affected invoices") | Support |

## Risks

- **The production run depends on MR !918.** The review found one blocker: an invoice ID that does not exist crashes the script and stops the whole batch. Sam will fix it on Monday 9 March, which leaves one day before the run. If the MR slips, the run and the customer emails slip with it.
- **Acme Freight deadline.** Acme Freight (Cairo) complained on 2 March. 14 of the 312 invoices are theirs, and their accountant closes the books for February on Monday 16 March. The current plan gets them corrected copies by 11 March. If MR !918 is late, I can rebuild their 14 invoices one at a time with the existing single-invoice mode.
````

</details>

<details open>
<summary>With the skill (103 words, passes)</summary>

````markdown
BILL-482 (wrong date on PDF invoices): the fix is live, but the rebuild of 312 wrong PDFs from February is at risk.

Release 4.13.0 went to production on Tuesday 3 March at 09:40 UTC, and new PDFs show the right date. The rebuild needs MR !918, and review found one blocker in it: an invoice ID that does not exist stops the whole batch.

Next steps:
- Sam fixes MR !918 on Monday 9 March.
- Omar runs the batch on production on Tuesday 10 March at 07:00 UTC.
- Support emails the corrected PDFs to the 41 customers on 10 and 11 March.
````

</details>

### Commit message

<details>
<summary>Without the skill (115 words, passes)</summary>

````text
fix(pdf): use customer time zone for invoice issue date

renderInvoice formatted invoice.created_at with
toISOString().slice(0, 10), which yields the UTC date. Customers east
of UTC therefore got the previous day on their PDF for any invoice
created between 00:00 local time and their UTC offset. Example: an
invoice created at 00:30 on 1 March in Cairo was dated 28 February.

Format the issue date with Intl.DateTimeFormat in the customer's IANA
time zone (customer.timezone) instead, and fall back to UTC when the
customer has none. The en-CA locale keeps the YYYY-MM-DD output.

Add tests for the Africa/Cairo case and for the UTC fallback.

PDFs that were already generated are not changed by this commit.

Refs: BILL-482
````

</details>

<details open>
<summary>With the skill (67 words, passes)</summary>

````text
fix(pdf): use customer time zone for invoice date

The PDF showed the UTC date of `created_at`. A customer east of UTC
saw the previous day for an invoice created between 00:00 local
time and their UTC offset. An invoice created on 1 March at 00:30
local time showed 28 February.

Format the date in the customer's `timezone`. Use UTC if the
customer has no time zone.

Refs: BILL-482
````

</details>

### MR description

<details>
<summary>Without the skill (260 words, blocked, 1 error)</summary>

````markdown
# fix(pdf): use customer time zone for invoice issue date

Related to BILL-482

## Problem

PDF invoices show the wrong issue date for customers east of UTC. Support reported it for customers in Cairo and Dubai: an invoice created on 1 March at 00:30 local time shows 28 February. Finance found 312 invoices with a wrong date in February. Customers in London are not affected.

## Root cause

`src/pdf/renderInvoice.js` built the issue date with `invoice.created_at.toISOString().slice(0, 10)`. That is the UTC date. The customer's `timezone` column (IANA name, e.g. `Africa/Cairo`) was never used, so any invoice created between 00:00 local time and the customer's UTC offset got the previous day.

## What this MR changes

- `src/pdf/renderInvoice.js`: format the issue date with `Intl.DateTimeFormat` in `customer.timezone`. If the customer has no time zone, fall back to `UTC`, which is the old behaviour.
- `test/pdf/renderInvoice.test.js`: two new tests.
  - An invoice created at `2026-02-28T22:30:00Z` for a customer in `Africa/Cairo` gets the issue date `2026-03-01`.
  - A customer with no time zone gets the UTC date.

The output format stays `YYYY-MM-DD`. The `en-CA` locale is there only because it formats dates that way.

## Testing

- `npm test`: 128 passing.

## Not in this MR

The 312 February PDFs with a wrong date are **not** regenerated. That needs a separate script and a decision from Finance. This MR only fixes PDFs rendered from now on.

## Notes for the reviewer

- Customers at UTC see no change.
- An invalid value in `customer.timezone` would make `Intl.DateTimeFormat` throw a `RangeError`. I did not add handling for that here; say so if you think it belongs in this MR.
````

</details>

<details open>
<summary>With the skill (169 words, passes)</summary>

````markdown
fix(pdf): use customer time zone for invoice date

## Why
The PDF invoice showed the UTC date of `invoice.created_at`, not the customer's local date. Customers east of UTC saw the previous day for an invoice created between 00:00 local time and their UTC offset. An invoice created on 1 March at 00:30 local time showed 28 February. Finance found 312 invoices with a wrong date in February.

## What changed
- `src/pdf/renderInvoice.js` formats the issue date in the customer's `timezone` with `Intl.DateTimeFormat`. The format stays `YYYY-MM-DD`.
- If the customer has no `timezone`, the code uses UTC, as before.
- `test/pdf/renderInvoice.test.js` has 2 new tests: one for `Africa/Cairo` and one for the UTC fallback.

## How to test
Run `npm test`. It must show 128 passing. The new test renders an invoice created at `2026-02-28T22:30:00Z` for `Africa/Cairo` and expects `2026-03-01`.

## Risk
- This MR does not rebuild the 312 old PDFs. That needs a separate script and a decision from Finance.
- No test covers a `timezone` value that is not a valid IANA name.

Ticket: BILL-482
````

</details>

The other four pairs are in [`examples/`](examples/): the Jira bug ticket, the release notes, the wiki page and the review comments.

More pairs, sentence by sentence, are in [`references/examples.md`](skills/simple-english/references/examples.md).

## 4. How to install and set up

### Requirements

- Claude Code or Cowork. The hooks load there. In plain chat on claude.ai, only the skill works and nothing checks the text.
- Node 18 or later.
- Claude Code v2.1.295 or later for `onFailure: block`. With it, a checker that crashes or times out blocks the tool call. The checker also blocks on its own errors, so older versions are safe for crashes but not for timeouts.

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

The rules, the word lists and the checker work the same way. The gate and the always-on rule are Claude Code hooks, so other agents do not block a send or a save. Use the [git hook](#check-commits-that-people-write) to check commits there.

### Check commits that people write

The same checker can run as a git `commit-msg` hook. Run this in a repo:

```sh
cp git-hooks/commit-msg .git/hooks/commit-msg
chmod +x .git/hooks/commit-msg
```

If the checker is not in that repo, set `SIMPLE_ENGLISH_CHECK` to the path of `check.mjs`.

### Change the rules

- Word lists: edit [`references/words.md`](skills/simple-english/references/words.md). A word in the filler lists blocks the tool call. A word in the swap table only warns. You do not need to touch the code.
- Limits: edit `LIMITS` at the top of [`scripts/check.mjs`](skills/simple-english/scripts/check.mjs). The defaults are 25 words for a sentence, 20 on average, grade 10, and 72 and 50 characters for a commit subject.
- Shapes: edit [`references/text-types.md`](skills/simple-english/references/text-types.md). Add a part there for a kind of text that your team writes often.

The words that AI overuses change from model to model. Check `words.md` when you move to a new model.

There is no allow-list. If a word is also a normal term in your work, list it only inside a filler phrase. For example, the list has "harness the power" but not "harness".

### Run the checker by hand

```sh
node skills/simple-english/scripts/check.mjs --type commit message.txt
node skills/simple-english/scripts/check.mjs --type mr --original old.md new.md
node skills/simple-english/scripts/check.mjs --type message slack.md
node skills/simple-english/scripts/check.mjs --type doc docs/setup.md
node skills/simple-english/scripts/check.mjs --type comment comment.txt
echo "Fixed the bug." | node skills/simple-english/scripts/check.mjs --type commit
```

The types are `commit`, `mr`, `bug`, `story`, `review`, `changelog`, `status`, `message`, `doc`, `comment` and `text`. Use `message` for chat and email, `doc` for pages and documents, and `text` for any other kind. Use `comment` for the text of a code comment. The checker removes the comment marks, such as `//` and `#`. Add `--json` for output a script can read. The exit code is 0 on a pass and 1 on an error.

To run the tests:

```sh
npm test
```

## Licence

MIT. See [LICENSE](LICENSE).
