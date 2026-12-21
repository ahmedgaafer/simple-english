# Rules for each kind of text

Each kind of text has its own reader, shape and length. The lengths are
starting targets. If the repo has a template or a commit style, the repo wins.

## Commit message

- Reader needs: what changed and why. The diff shows how.
- Shape: a subject written as a command, about 50 characters, 72 at most, no
  full stop. A blank line. Body lines of 72 characters at most. Trailers as
  the repo uses them.
- Length: the subject plus 0 to 6 short lines.
- Cut: "This commit…", a list of every file, test logs, a "Summary" heading.
- Style: check `git log -10`. Use Conventional Commits (`fix(auth): …`) only
  if the repo already does.

## MR or PR description

- Reader needs: what changes, why, how to test it, and the risk.
- Shape: a first line like a commit subject. Then these parts, as the repo
  template allows: Why, What changed, How to test, Risk, Ticket.
- Length: 50 to 200 words.
- Cut: a summary that repeats the title, "Key changes include", a
  file-by-file story, unticked checklists, emoji headings.

## Jira bug

- Reader needs: how to see the bug, and what is wrong.
- Shape: a title of 10 words at most. Environment. Numbered steps. Expected
  result. Actual result. How often it happens.
- Length: 40 to 150 words, plus logs.
- Cut: the story of how someone found the bug, and guesses written as facts.

## Jira story or task

- Reader needs: who wants what and why, and how we know it is done.
- Shape: one line with who, what and why. Then acceptance criteria, one
  testable sentence each.
- Length: 30 to 120 words.
- Cut: "This ticket aims to…", background that repeats the title, lists of
  benefits.

## Code review comment

- Reader needs: the problem, why it matters, and one way to fix it.
- Shape: about the code, not the person. Mark optional points with "Nit:"
  or "Optional:". Say if the point blocks the merge.
- Length: 1 to 3 sentences.
- Cut: praise before the point, stacked hedges.

## Release notes

- Reader needs: what changed for the user.
- Shape: groups from Keep a Changelog: Added, Changed, Deprecated, Removed,
  Fixed, Security. Breaking changes come first, with the action the user
  must take.
- Length: one line for each change.
- Cut: internal refactors, "We're excited to announce".

## Status update

- Reader needs: the state, the blocker, the owner and the date.
- Shape: the first line says done, blocked or at risk. Then the next step,
  the owner and the date.
- Length: 2 to 4 sentences.
- Cut: greetings, "quick update", "great progress".

## Sources

Commit rules: Chris Beams, Tim Pope, Git SubmittingPatches and the Linux
kernel guide. MR rules: Google's guide to change descriptions. Jira rules:
Atlassian's pages on bug reports, user stories and acceptance criteria.
Release note groups: Keep a Changelog 1.1.0.
