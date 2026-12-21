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
