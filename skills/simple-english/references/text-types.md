# Rules for each kind of text

Each kind of text has its own reader, shape and length. The lengths are
starting targets. If the place has a template or a style, the place wins.
This means the repo's commit style, the MR template, the team's ticket
fields, and the format of a channel or a wiki.

The kinds below are the common ones. They are not the full list. For a kind
that is not here, go to [Any other text](#any-other-text).

- Code work: [Commit message](#commit-message),
  [MR or PR description](#mr-or-pr-description),
  [Code review comment](#code-review-comment), [Code comment](#code-comment),
  [Release notes](#release-notes)
- Tickets: [Bug report](#bug-report), [Story or task](#story-or-task)
- Messages: [Chat message](#chat-message), [Email](#email),
  [Status update](#status-update)
- Documents: [Document or page](#document-or-page)

## Commit message

- Reader needs: what changed and why. The diff shows how.
- Shape: a subject written as a command, about 50 characters, 72 at most, no
  full stop. A blank line. Body lines of 72 characters at most. Trailers as
  the repo uses them.
- Length: the subject plus 0 to 6 short lines.
- Cut: "This commit…", a list of every file, test logs, a "Summary" heading.
- Style: check `git log -10`. Use Conventional Commits (`fix(auth): …`) only
  if the repo already does.
- Checker type: `commit`.

## MR or PR description

- Reader needs: what changes, why, how to test it, and the risk.
- Shape: a first line like a commit subject. Then these parts, as the repo
  template allows: Why, What changed, How to test, Risk, Ticket.
- Length: 50 to 200 words.
- Cut: a summary that repeats the title, "Key changes include", a
  file-by-file story, unticked checklists, emoji headings.
- Checker type: `mr`.

## Bug report

For Jira, Linear, GitHub and GitLab issues, and any other tracker.

- Reader needs: how to see the bug, and what is wrong.
- Shape: a title of 10 words at most. Environment. Numbered steps. Expected
  result. Actual result. How often it happens.
- Length: 40 to 150 words, plus logs.
- Cut: the story of how someone found the bug, and guesses written as facts.
- Checker type: `bug`.

## Story or task

- Reader needs: who wants what and why, and how we know it is done.
- Shape: one line with who, what and why. Then acceptance criteria, one
  testable sentence each.
- Length: 30 to 120 words.
- Cut: "This ticket aims to…", background that repeats the title, lists of
  benefits.
- Checker type: `story`.

## Code review comment

Also for a comment on a ticket, a page or a document.

- Reader needs: the problem, why it matters, and one way to fix it.
- Shape: about the code, not the person. Mark optional points with "Nit:"
  or "Optional:". Say if the point blocks the merge.
- Length: 1 to 3 sentences.
- Cut: praise before the point, stacked hedges.
- Checker type: `review`.

## Code comment

For a comment in a code file: a line comment, a block comment, a doc
comment or a TODO.

- Reader needs: what the code cannot say. Why it does this, what limit it
  works around, what breaks if someone changes it.
- Shape: a full sentence on the line above the code. For a doc comment, the
  first sentence says what the function does. Then say only what the names
  and the types do not show: units, limits, errors, side effects. Use the
  doc format of the language, such as JSDoc or a docstring. A TODO names
  the missing work and its ticket or owner.
- Length: 1 to 3 lines. A doc comment for a public function can be longer.
- Cut: a comment that repeats the code, such as "increment the counter".
  The story of the change, such as "Updated to use the new client" or
  "Fixed the bug", because the commit message holds it. "Note that",
  "This function is responsible for", praise such as "robust" or
  "elegant", and banner lines.
- Keep as they are: tool directives such as `eslint-disable` and `noqa`,
  licence headers, commented-out code, and comments that other people
  wrote.
- Checker type: `comment`. Give it the comment text only. It removes the
  comment marks.

## Release notes

- Reader needs: what changed for the user.
- Shape: groups from Keep a Changelog: Added, Changed, Deprecated, Removed,
  Fixed, Security. Breaking changes come first, with the action the user
  must take.
- Length: one line for each change.
- Cut: internal refactors, "We're excited to announce".
- Checker type: `changelog`.

## Status update

- Reader needs: the state, the blocker, the owner and the date.
- Shape: the first line says done, blocked or at risk. Then the next step,
  the owner and the date.
- Length: 2 to 4 sentences.
- Cut: greetings, "quick update", "great progress".
- Checker type: `status`.

## Chat message

For Slack, Teams and other chat tools.

- Reader needs: the point, and what they must do, if anything.
- Shape: the point in the first sentence, because the preview shows only
  that. Then the detail the reader needs to act. If you ask for something,
  say who must do it and by when. Use a thread or a list for more than 3
  points.
- Length: 1 to 5 sentences.
- Cut: "Hey team!", "Just wanted to…", "Hope you are well", a question
  with no deadline, a thank-you line that says nothing.
- Checker type: `message`.

## Email

- Reader needs: why you write, and what they must do and by when.
- Shape: a subject that states the point, such as "Server move on 9 June:
  reply by 6 June". The first sentence gives the reason and the request. Then the facts the reader needs to decide. One clear
  next step at the end. For a reader outside the team, explain each term
  they may not know, or use an everyday word.
- Length: 50 to 150 words.
- Cut: "I hope this email finds you well", a history of the thread,
  "Please do not hesitate to contact me", a sign-off that repeats the request.
- Checker type: `message`.

## Document or page

For READMEs, wiki and Confluence pages, how-to guides, reports and plans.

- Reader needs: to find one answer fast. Most readers scan and do not read
  the whole page.
- Shape: a title that names the task or the topic. A first paragraph that
  says what the page is for and who needs it. Headings that say what each
  part holds. Numbered steps for a task, one action in each step, the
  command in a code block. A table for facts with the same fields.
- Length: as long as the content needs. Split a page over about 600 words.
- Cut: "This document aims to…", "Introduction" and "Conclusion" parts that
  repeat the page, a history of how the team decided, promises about future
  work with no owner.
- Checker type: `doc`.

## Any other text

Use this for a kind that is not above, such as an announcement, a post, a
plan, slide text or an answer for a customer.

1. Name the reader. What do they know, and what do they not know?
2. Decide what the reader must know or do after reading. Put that in the
   first sentence.
3. Add only the facts the reader needs to do it: who, what, when, where,
   how much.
4. Pick the nearest kind above and copy its shape. An announcement is a
   status update for more people. A reply to a customer is an email.
5. Stop when the reader has what they need. Do not add a summary.

- Checker type: `text`.

## Sources

Commit rules: Chris Beams, Tim Pope, Git SubmittingPatches and the Linux
kernel guide. MR rules: Google's guide to change descriptions. Ticket rules:
Atlassian's pages on bug reports, user stories and acceptance criteria.
Release note groups: Keep a Changelog 1.1.0. The shapes for messages,
emails and documents apply the US federal plain language guidelines and the
GOV.UK guidance on writing for the web. Both say: main point first, useful
headings, lists for steps.
