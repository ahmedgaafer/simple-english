Title: PDF invoice shows the previous day east of UTC

Environment: production, `invoice-service`, PDF invoices. Support has reports from customers in Cairo and Dubai.

Steps:
1. Take a customer whose `timezone` is `Africa/Cairo`.
2. Create an invoice for this customer on 1 March at 00:30 local time.
3. Open the PDF invoice.

Expected: the PDF shows 1 March as the issue date.
Actual: the PDF shows 28 February.

How often: every time, for an invoice created between 00:00 local time and the customer's UTC offset. Customers in London see the right date.

Impact: Finance found 312 invoices with a wrong date in February.

Cause: `src/pdf/renderInvoice.js` formats `invoice.created_at` with `toISOString().slice(0, 10)`. That gives the UTC date. The code does not use the customer's `timezone` column.

Open point: a code fix does not change the 312 PDFs. They need a separate script and a decision from Finance.
