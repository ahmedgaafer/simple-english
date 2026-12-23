# BILL-482: Wrong issue date on PDF invoices

**Week ending Friday 6 March 2026 · Owner: Omar**

**Status:** The fix is live. Correcting the old PDFs is scheduled for Tuesday 10 March and is on track, with one dependency (MR !918).

## Summary

PDF invoices showed the UTC date instead of the customer's local date, so customers east of UTC saw the previous day on invoices created shortly after local midnight. Customers in the UTC time zone were not affected, and we have no customers west of UTC.

## Done this week

- **Fix released.** Release 4.13.0 went to production on Tuesday 3 March at 09:40 UTC. New PDFs show the right date since then.
- **Scope confirmed.** 312 PDFs from February still show the wrong date. They belong to 41 customers. Only the issue date is wrong, by one day; the amounts and invoice numbers are correct.
- **Finance decision made.** On 5 March, Laila Mansour (finance lead) decided to rebuild all 312 PDFs and email each customer the corrected copies. No credit notes are needed, because amounts and invoice numbers do not change.
- **Rebuild script written.** `npm run pdf:rebuild` rebuilds a single PDF, has a dry-run mode, and keeps the old file.
- **Batch mode in review.** Sam's MR !918 adds a batch mode. On staging it rebuilt 312 PDFs in 6 minutes.

## Next steps

| When | What | Who |
|---|---|---|
| Mon 9 March | Fix the review findings on MR !918, then merge | Sam |
| Tue 10 March, 07:00 UTC | Run the batch rebuild on production | Omar |
| 10–11 March | Email the corrected PDFs to the 41 customers (list: sheet "BILL-482 affected invoices") | Support |

## Risks

- **The production run depends on MR !918.** The review found one blocker: an invoice ID that does not exist crashes the script and stops the whole batch. Sam will fix it on Monday 9 March, which leaves one day before the run. If the MR slips, the run and the customer emails slip with it.
- **Acme Freight deadline.** Acme Freight (Cairo) complained on 2 March. 14 of the 312 invoices are theirs, and their accountant closes the books for February on Monday 16 March. The current plan gets them corrected copies by 11 March. If MR !918 is late, I can rebuild their 14 invoices one at a time with the existing single-invoice mode.
