# What must never change

The rewrite changes wording only. Keep each item below exactly as it is,
character for character. Run the checker with `--original` to find lost
facts.

- Code, and anything in backticks or code blocks: names, file paths,
  command flags, config keys, SQL and regexes.
- Error messages, log lines and stack traces, because people search for them.
- Numbers, units, versions, dates, commit hashes, ticket keys, MR numbers
  and URLs.
- Text quoted from users, specs, contracts or reviewers.
- Text that the person tells you to send word for word. If the gate blocks
  it, do not rewrite it. Show the reasons to the person and ask what to do.
- Names of people, teams, products, channels and places, and @mentions.
- Dates, times, prices and amounts of money, with their time zone or
  currency.
- Legal, contract and policy wording.
- In code files: comments that other people wrote, tool directives such as
  `eslint-disable` and `noqa`, licence headers and commented-out code.
- Exact technical terms: idempotent, race condition, mutex, p95, rollback,
  deprecate.
- Requirement words: MUST, SHOULD, MAY, and "shall" in a contract.
- Real limits and real doubt: "Not tested on Windows", "Postgres 14 or
  later only".
- "Not", "unless" and "only if". A split sentence must keep its condition.
- Conventions of the place: commit types, trailers such as Signed-off-by
  and Co-authored-by, templates, and the fields of a ticket or a page.

Two risks need care:

1. A text that uses familiar words but leaves out a condition is not plain
   language.
2. When a fact is missing, ask for it. Do not invent one.
