# Release notes: 4.13.0

Released to production on 3 March 2026 at 09:40 UTC.

**Action needed if you:**

- still call `GET /v1/invoices/:id/pdf-legacy` (removed in this release), or
- parse the invoice list CSV export with a fixed number of columns (one column added).

## Breaking changes

### `GET /v1/invoices/:id/pdf-legacy` is removed

This endpoint was deprecated in 4.9.0 and no longer exists.

Use `GET /v1/invoices/:id/pdf` instead.

## Changed

### New `currency` column in the invoice list CSV export

The CSV export of the invoice list has a new column, `currency`. It is added as the last column, so the position of every existing column is unchanged.

If your code reads columns by name or by position, it keeps working. If it expects an exact number of columns or an exact header row, update it.

## Fixed

### PDF invoices showed the UTC date instead of the customer's local date

The issue date on PDF invoices was the UTC date. For customers in time zones east of UTC, invoices created between 00:00 local time and the customer's UTC offset showed the previous day. For example, for a customer at UTC+2, an invoice created at 00:30 local time on 1 March was dated 28 February.

PDFs now show the date in the customer's local time zone. Customers in the UTC time zone were not affected.

**Invoices created before this release:** PDFs created before 3 March 2026, 09:40 UTC are not changed by the release itself. On the affected February invoices only the issue date is wrong, by one day; amounts and invoice numbers are correct. We will rebuild these PDFs, and affected customers will receive corrected copies by email on 10 and 11 March.
