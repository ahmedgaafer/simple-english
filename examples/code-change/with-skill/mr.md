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
