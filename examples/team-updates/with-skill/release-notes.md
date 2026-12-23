# Release 4.13.0

Release 4.13.0 went to production on Tuesday 3 March 2026 at 09:40 UTC.

## Removed (breaking change)

- The endpoint `GET /v1/invoices/:id/pdf-legacy` no longer exists. We deprecated it in 4.9.0. Call `GET /v1/invoices/:id/pdf` instead.

## Added

- The CSV export of the invoice list has a new `currency` column. It is the last column, so the other columns keep their position.

## Fixed

- PDF invoices now show the issue date in the customer's local time zone, not in UTC. Before this release, customers east of UTC saw the previous day on invoices created between 00:00 local time and their UTC offset. Some PDFs from February still show the wrong date. On 10 and 11 March, we will email corrected copies to the customers who have such PDFs.
