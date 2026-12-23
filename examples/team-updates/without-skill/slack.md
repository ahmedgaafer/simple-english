*Wrong date on some February PDF invoices (BILL-482): what to tell customers and what we need from you*

*What happened*
Some PDF invoices showed an issue date one day too early. It hit invoices created just after midnight for customers in time zones ahead of UTC (Cairo, Dubai, etc.). Customers on UTC were not affected.

*Where we are*
• Fixed in release 4.13.0, live since Tue 3 March, 09:40 UTC. Every PDF created since then has the right date.
• 312 PDFs from February still show the wrong date. They belong to 41 customers.
• On those PDFs only the issue date is wrong, and only by one day. The amounts and invoice numbers are correct.

*What to tell customers*
• The issue date on some of their February invoices is one day early. Nothing else on the invoice is wrong.
• The problem is fixed, and new invoices show the right date.
• They will get corrected copies by email on 10 or 11 March, and should replace the old copies with them.
• No credit notes are needed, because the amounts and invoice numbers don't change. (Decided by Laila Mansour in Finance on 5 March.)

*What we need from you*
• *Tue 10 March, 07:00 UTC:* I rebuild all 312 PDFs on production. I'll post here when it's done. Please don't send anything before that.
• *10–11 March:* email each of the 41 customers their corrected PDFs. The rebuild does not email anyone, so this step is yours. The customers and their invoices are in the sheet "BILL-482 affected invoices".
• *Please do Acme Freight (Cairo) first.* They complained on 2 March, 14 of the 312 invoices are theirs, and their accountant closes February's books on Mon 16 March. I'm emailing their accounts manager, Ms. Rana Haddad, today to explain.

Questions? Reply in this thread or ping me.
