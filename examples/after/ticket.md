Title: PDF invoice shows the UTC date, not the customer's local date

Environment: invoice-service, PDF invoices. Customers in Cairo and Dubai report it. Customers in London are not affected.

Steps:
1. Use a customer with `timezone` set to `Africa/Cairo`.
2. Create an invoice on 1 March at 00:30 local time.
3. Open the PDF invoice.

Expected: the issue date is 1 March.
Actual: the issue date is 28 February.

How often: every time, for customers east of UTC, for invoices created between 00:00 local time and their UTC offset. Finance found 312 invoices with a wrong date in February.

Cause: `src/pdf/renderInvoice.js` formats `invoice.created_at` with `toISOString().slice(0, 10)`. This gives the UTC date. The code does not read the customer's `timezone` column (an IANA name, such as `Africa/Cairo`).

Open question: the 312 old PDFs still show the wrong date. Fixing them needs a separate script and a decision from Finance.
