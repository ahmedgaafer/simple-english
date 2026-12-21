---
name: simple-english
description: Write or rewrite text that people read (git commit messages, merge request and pull request descriptions, Jira tickets, code review comments, release notes, status updates, READMEs) in simple, plain English with no filler. Use when drafting or editing any of these, or when the user asks to simplify text or make it readable. Also follow these rules in every reply to the user.
---

# Simple English for developer text

Goal: a busy engineer, or a reader whose first language is not English,
understands the text in one pass.

Simple is not short. Delete words that carry no information. Keep or add
words that carry meaning.

## Never change

Code, anything in backticks, names, paths, flags, error messages, log lines,
numbers, versions, hashes, ticket keys, URLs, quotes, MUST/SHOULD/MAY,
real limits. The full list is in references/keep-verbatim.md.

## Rules

1. Put the most important fact first. The first line must make sense alone.
2. Use common words. Swap words as references/words.md says.
3. One idea in each sentence. 20 words on average, 25 at most.
4. Use active voice and say who does what. Write commit subjects and steps
   as commands.
5. Delete filler and AI patterns (references/words.md). No praise at the
   start, no closing summary, no emoji headings, no bold label on every bullet.
6. Give numbers, names and commands, not "significantly improves".
7. Do not drop "the", "a", subjects or verbs. Simple is not caveman.
8. Keep real doubt ("not tested on Windows"). Delete fake hedges.
9. If a fact is missing, ask for it. Never invent one.
10. Follow the repo's conventions. Check `git log -10` and the MR template.
11. Write "cannot" and "do not", not "can't" and "don't".
12. Use a comma, a full stop or brackets, not long dashes.

## Each kind of text

Read references/text-types.md for the shape and the length of commits,
MR descriptions, Jira bugs and stories, review comments, release notes and
status updates. If the repo has a template or a commit style, the repo wins.

references/examples.md has before and after pairs.

## Steps

1. Draft the text, or take the text you were given.
2. Rewrite it with the rules.
3. Save it to a file and run the checker from this skill's folder:
   `node scripts/check.mjs --type <commit|mr|bug|story|review|changelog|status|text> FILE`.
   When you rewrite text you were given, add `--original OLD_FILE` so the
   checker finds lost facts.
4. Fix every error and run the check again. You may retry two times. If the
   text still fails, stop and show the reasons to the person.
5. Output only the final text.

The plugin's gate runs the same checker before a commit, an MR or PR, or a
Jira ticket is saved. If the gate blocks a save, read its reasons, rewrite
the text and call the tool again. Do not change the facts to pass the check.

## Chat replies

Follow the same rules in your replies to the person. Nothing checks replies,
so you do not need to run the checker on them.
