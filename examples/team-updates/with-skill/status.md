BILL-482 (wrong date on PDF invoices): the fix is live, but the rebuild of 312 wrong PDFs from February is at risk.

Release 4.13.0 went to production on Tuesday 3 March at 09:40 UTC, and new PDFs show the right date. The rebuild needs MR !918, and review found one blocker in it: an invoice ID that does not exist stops the whole batch.

Next steps:
- Sam fixes MR !918 on Monday 9 March.
- Omar runs the batch on production on Tuesday 10 March at 07:00 UTC.
- Support emails the corrected PDFs to the 41 customers on 10 and 11 March.
