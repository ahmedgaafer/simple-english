# PDF invoice shows the previous day as issue date for customers east of UTC

**Project:** BILL
**Type:** Bug
**Component:** invoice-service / PDF rendering

## Summary

The issue date printed on PDF invoices is the UTC date, not the customer's local date. For customers in time zones east of UTC, an invoice created shortly after local midnight is dated one day too early.

## Impact

- Reported by support today: customers in Cairo and Dubai see the wrong date on their PDF invoices. Customers in London are fine.
- Finance found 312 invoices with a wrong date in February.
- The error can push an invoice into the wrong month: an invoice created on 1 March at 00:30 local time is dated 28 February.

## Steps to reproduce

1. Pick a customer whose `timezone` is `Africa/Cairo` (UTC+2).
2. Create an invoice at 00:30 local time on 1 March (`created_at = 2026-02-28T22:30:00Z`).
3. Render the PDF invoice.

**Expected:** issue date `2026-03-01`
**Actual:** issue date `2026-02-28`

## Root cause

`src/pdf/renderInvoice.js` formats the date with:

```js
invoice.created_at.toISOString().slice(0, 10)
```

`toISOString()` always returns UTC, so the PDF gets the UTC date. The `timezone` column on the customer (IANA name, e.g. `Africa/Cairo`) exists but is not used.

**Who is affected:** every customer east of UTC, for invoices created between 00:00 local time and their UTC offset. For example:

| Customer time zone | Affected window (local time) |
|---|---|
| Cairo (UTC+2) | 00:00–02:00 |
| Dubai (UTC+4) | 00:00–04:00 |

## Proposed fix

Format the issue date in the customer's time zone (`customer.timezone`), and fall back to UTC when the customer has no time zone set. Cover both cases with unit tests.

## Acceptance criteria

- An invoice created at `2026-02-28T22:30:00Z` for a customer in `Africa/Cairo` shows `2026-03-01` as its issue date.
- A customer with no time zone gets the UTC date, as before.
- The date format on the PDF is unchanged (`YYYY-MM-DD`).

## Open question: the 312 existing PDFs

The code fix only affects PDFs rendered from now on. The 312 February invoices that already have a wrong date will stay wrong until they are regenerated. That needs a separate script and a decision from Finance on whether and how to reissue them. Not in scope for the code fix.
