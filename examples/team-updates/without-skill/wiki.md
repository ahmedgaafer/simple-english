# How to rebuild an invoice PDF

Use the `pdf:rebuild` script in `invoice-service` when a stored invoice PDF is wrong and has to be generated again from the invoice data. It was written for BILL-482, where 312 February PDFs showed an issue date that was one day early.

> This page describes the script as it is once MR !918 ("Add batch mode to pdf:rebuild") is merged. Before that, only the single-invoice mode exists.

## Before you start

- You need the `billing-admin` role. The script does not run without it.
- You need the ID of each invoice you want to rebuild.
- Run the commands from the root of the `invoice-service` repo.

## What the script does

- Rebuilds the PDF for each invoice you give it.
- Keeps the old file as `<ID>.v1.pdf`, so nothing is lost.
- Does **not** email the customer. Sending the corrected PDF is a separate, manual step (see "After the rebuild").

## Options

| Option | What it does |
|---|---|
| `--invoice <ID>` | Rebuilds the PDF of one invoice. |
| `--from-file <file>` | Rebuilds the PDFs of all invoices listed in a file, one invoice ID per line. |
| `--dry-run` | Prints what the script would do and changes nothing. |

## Rebuild one PDF

1. Do a dry run and check the output:

   ```sh
   npm run pdf:rebuild -- --invoice <ID> --dry-run
   ```

2. Run it for real:

   ```sh
   npm run pdf:rebuild -- --invoice <ID>
   ```

## Rebuild many PDFs (batch mode)

1. Create a text file with one invoice ID per line, for example `ids.txt`:

   ```text
   10231
   10232
   10240
   ```

2. Do a dry run and check the output:

   ```sh
   npm run pdf:rebuild -- --from-file ids.txt --dry-run
   ```

3. Run it for real:

   ```sh
   npm run pdf:rebuild -- --from-file ids.txt
   ```

For a sense of timing: 312 PDFs took 6 minutes on staging.

### Invoice IDs that do not exist

If an ID in the file does not exist, the script logs that ID and carries on with the rest of the list. At the end it exits with code 1, so you can tell that at least one ID failed.

When that happens, look for the bad IDs in the log, correct them, and run the script again for just those invoices.

## After the rebuild

1. Check a few of the new PDFs to confirm they are correct. The old versions are still there as `<ID>.v1.pdf` if you need to compare.
2. Arrange for the customers to receive the corrected PDFs. The script never emails anyone; for BILL-482, Support emails the corrected copies.

## Quick reference

```sh
# One invoice
npm run pdf:rebuild -- --invoice <ID>

# Many invoices, one ID per line in ids.txt
npm run pdf:rebuild -- --from-file ids.txt

# Add --dry-run to see what would happen without changing anything
npm run pdf:rebuild -- --from-file ids.txt --dry-run
```
