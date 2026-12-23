# Task input (same for both writers)

You are working in the repo `invoice-service` (Node, Express, Postgres). The team uses GitLab and Jira. The Jira project key is BILL. Commit style in `git log`: Conventional Commits, for example `fix(api): return 404 for unknown customer`.

## Bug report from support (Slack, today)

> Customers in Cairo and Dubai say the PDF invoice shows the wrong date. An invoice created on 1 March at 00:30 local time shows 28 February. Finance noticed 312 invoices with a wrong date in February. Customers in London are fine.

## What you found

- `src/pdf/renderInvoice.js` formats `invoice.created_at` with `toISOString().slice(0, 10)`. That gives the UTC date, not the customer's local date.
- Customers have a `timezone` column (IANA name, such as `Africa/Cairo`). It was not used.
- Customers east of UTC see the previous day for invoices created between 00:00 and their UTC offset.

## The diff

```diff
--- a/src/pdf/renderInvoice.js
+++ b/src/pdf/renderInvoice.js
@@ -12,7 +12,11 @@ function renderInvoice(invoice, customer) {
-  const issueDate = invoice.created_at.toISOString().slice(0, 10);
+  const issueDate = new Intl.DateTimeFormat('en-CA', {
+    timeZone: customer.timezone || 'UTC',
+    year: 'numeric', month: '2-digit', day: '2-digit',
+  }).format(invoice.created_at);
--- a/test/pdf/renderInvoice.test.js
+++ b/test/pdf/renderInvoice.test.js
+  it('uses the customer time zone for the issue date', () => {
+    const inv = { created_at: new Date('2026-02-28T22:30:00Z') };
+    expect(render(inv, { timezone: 'Africa/Cairo' }).issueDate).toBe('2026-03-01');
+  });
+  it('falls back to UTC when the customer has no time zone', () => { ... });
```

Test run: `npm test` → 128 passing. You did not regenerate the 312 old PDFs; that needs a separate script and a decision from Finance.

## What to write

1. The Jira bug ticket for this (title and description).
2. The git commit message for the diff. The ticket key is BILL-482.
3. The GitLab MR description.

Write each one in a separate file: `ticket.md`, `commit.txt`, `mr.md`. Write only those three files.
