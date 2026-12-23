---
name: simple-english
description: Write or rewrite any text that other people will read in simple, plain English with no filler. Use it for every text that is sent, posted, published or saved for someone else, whatever the tool or the format. Examples are commit messages, pull request and merge request descriptions, tickets and issues, comments, code comments, chat messages, emails, documents, wiki pages, READMEs, release notes, announcements and status updates. The list is not complete. Also use it when the user asks to simplify text or make it readable, and follow these rules in every reply to the user.
---

# Simple English for text that people read

Goal: a busy reader, or a reader whose first language is not English,
understands the text in one pass.

Simple is not short. Delete words that carry no information. Keep or add
words that carry meaning.

## When this skill applies

Decide by the reader, not by the tool or the format. Ask one question:
will a person other than the author read this text, now or later? If yes,
the skill applies.

Some kinds of such text:

- Code work: commit messages, MR and PR titles and descriptions, review
  comments, code comments, issues, release notes, READMEs and docs.
- Tickets: Jira, Linear, GitHub and GitLab tickets, and their comments.
- Messages: Slack and Teams messages, emails, announcements, status updates.
- Documents: wiki and Confluence pages, reports, plans, guides, slides.

These are examples. A kind of text that is not in the list still counts
when another person will read it.

The skill does not apply to:

- code, data, config and logs, and the strings inside code, unless the
  person asks. Comments in code are text for people, so the skill covers
  them.
- text that only a program reads, such as a prompt for another agent
- text that the person tells you to send word for word
- text in another language. Write it in that language. Keep rules 1, 3, 6
  and 9, and skip the word lists and the checker.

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
10. Follow the conventions of the place. In a repo, check `git log -10` and
    the MR template. In a channel or a wiki, match the format people use there.
11. Write "cannot" and "do not", not "can't" and "don't".
12. Use a comma, a full stop or brackets, not long dashes.

## Each kind of text

Read references/text-types.md for the shape and the length of each kind.
It covers commits, MR descriptions, bug reports, stories, review comments,
code comments, release notes, status updates, chat messages, emails and
documents. For a
kind that is not there, use its last part, "Any other text". If the place
has a template or a style, the place wins.

references/examples.md has before and after pairs.

## Steps

1. Draft the text, or take the text you were given.
2. Rewrite it with the rules.
3. Save it to a file and run the checker from this skill's folder:
   `node scripts/check.mjs --type <commit|mr|bug|story|review|changelog|status|message|doc|comment|text> FILE`.
   Use `message` for chat and email, `doc` for pages and documents,
   `comment` for a code comment, and `text` for any other kind. When you rewrite text you were given, add
   `--original OLD_FILE` so the checker finds lost facts.
4. Fix every error and run the check again. You may retry two times. If the
   text still fails, stop and show the reasons to the person.
5. Output only the final text.

The plugin's gate runs the same checker before a tool sends or saves text
for other people. It covers commits, MRs and PRs, issues, tickets, comments,
chat messages, emails and pages. If the gate blocks a call, read its
reasons, rewrite the text and call the tool again. Do not change the facts
to pass the check. If the gate blocks text that the person gave you word for
word, do not rewrite it. Show the reasons to the person and ask what to do.

## Code comments

Write each comment in code that you add or change with the same rules.
Say why the code does something, not what it does. The gate does not read
code files, so nothing checks a comment when you save it. A comment of one
or two lines does not need the checker. For a doc comment or a longer
block, run the checker with `--type comment` on the comment text. Do not
rewrite a comment that someone else wrote, unless the person asks.

## Chat replies

Follow the same rules in your replies to the person. Nothing checks replies,
so you do not need to run the checker on them.
