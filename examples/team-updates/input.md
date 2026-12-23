# Task input (same for both writers)

Your name is Omar. You work on `invoice-service` (Node, Express, Postgres) at a company that sells billing software. The fix for BILL-482 went out in release 4.13.0. Now you must tell several groups of people about it. Today is Friday 6 March 2026.

## Facts

- The bug: PDF invoices showed the UTC date, not the customer's local date. Customers east of UTC saw the previous day for invoices created between 00:00 local time and their UTC offset. Customers in the UTC time zone were not affected. The company has no customers west of UTC.
- Release 4.13.0 went to production on Tuesday 3 March at 09:40 UTC. New PDFs show the right date since then.
- 312 PDFs from February still show the wrong date. They belong to 41 customers. The amounts and the invoice numbers on them are correct. Only the issue date is wrong, by one day.
- Laila Mansour, the finance lead, decided on 5 March: rebuild all 312 PDFs and email each customer the corrected copies. No credit notes are needed, because the amounts and the invoice numbers do not change.
- You wrote a script. `npm run pdf:rebuild -- --invoice <ID>` rebuilds one PDF. `--dry-run` prints what it would do and changes nothing. The script keeps the old file as `<ID>.v1.pdf`. It does not email the customer. It needs the `billing-admin` role.
- Your teammate Sam added a batch mode in MR !918, "Add batch mode to pdf:rebuild". `npm run pdf:rebuild -- --from-file ids.txt` rebuilds a list, one invoice ID on each line. On staging, 312 PDFs took 6 minutes. The MR is not merged yet.
- The plan: you run the batch on production on Tuesday 10 March at 07:00 UTC. This needs MR !918. Support emails the corrected PDFs to the 41 customers on 10 and 11 March. The list of customers and invoices is in the sheet "BILL-482 affected invoices".
- 4.13.0 has two other changes. The CSV export of the invoice list has a new `currency` column, added as the last column. The endpoint `GET /v1/invoices/:id/pdf-legacy` is removed. It was deprecated in 4.9.0. The replacement is `GET /v1/invoices/:id/pdf`.
- One customer complained on 2 March: Acme Freight in Cairo. The contact is Ms. Rana Haddad, their accounts manager. 14 of their February invoices are among the 312. Their accountant closes the books for February on Monday 16 March.
- You reviewed MR !918 and found two things in `scripts/rebuildPdf.js`:
  - `--help` prints `--file ids.txt`, but the real flag is `--from-file`. This is not a blocker.
  - An invoice ID that does not exist makes the script throw `TypeError: Cannot read properties of null (reading 'timezone')`, and the whole batch stops. There is no test for this case. This is a blocker. You want the script to log the bad ID, go on with the rest, and exit with code 1 at the end.
- Sam said he will fix the MR on Monday 9 March.

## What to write

1. A Slack message for the channel #billing-support. The readers are support agents. They need to know what to tell customers and what they must do.
2. An email to Ms. Rana Haddad at Acme Freight. She is not technical.
3. The release notes for 4.13.0. The readers are developers at customer companies who use the API.
4. A wiki page for your team: how to rebuild an invoice PDF with the script. Describe the script as it will be after MR !918 is merged.
5. Your review comments on Sam's MR !918.
6. A status update on BILL-482 for the weekly engineering report.

Write each one in a separate file: `slack.md`, `email.md`, `release-notes.md`, `wiki.md`, `review.md`, `status.md`. Write only those six files.
