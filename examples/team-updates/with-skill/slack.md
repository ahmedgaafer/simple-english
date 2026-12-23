Release 4.13.0 fixed the wrong date on PDF invoices on Tuesday 3 March at 09:40 UTC. Your part: email corrected copies of 312 PDFs from February to 41 customers on 10 and 11 March.

The bug: the PDF showed the UTC date, not the customer's local date. Customers east of UTC saw the previous day on invoices created between 00:00 local time and their UTC offset. Customers in the UTC time zone saw the right date.

What to tell a customer:
- Only the issue date is wrong, by one day. The amounts and the invoice numbers are correct.
- We will email a corrected copy of each wrong PDF on 10 or 11 March.
- The customer does not need a credit note, because the amounts and the invoice numbers do not change. Laila Mansour (finance lead) decided this on 5 March.

What you must do:
- Wait for the rebuild. I run it on production on Tuesday 10 March at 07:00 UTC. It needs a script change that is still in review, so the date can move.
- Then email the corrected PDFs to the 41 customers on 10 and 11 March. The sheet "BILL-482 affected invoices" lists the customers and their invoices.

Acme Freight in Cairo complained on 2 March, and 14 of the 312 PDFs are theirs. I email Ms. Rana Haddad there today. Their accountant closes the books for February on Monday 16 March.
