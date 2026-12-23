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
